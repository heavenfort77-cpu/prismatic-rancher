// Static check for the game's ES modules (game-code-clean 18.5, adapted for modules).
// Usage: node tools/check-static.cjs src/*.js     Exit 1 on any FAIL.
// FAIL: syntax, calls to undefined functions, duplicate declarations or keys,
// functions over 60 lines, nesting over 4, a comment after code on the same line
// (owner rule 20), `new THREE.*Material` outside src/materials.js (perf skill 0),
// a player-facing t('key') with no CONFIG.text key.
const fs = require('fs');
const path = require('path');
function need(name) {
  for (const t of [name, '/opt/npm-tools/node_modules/' + name, path.join(process.cwd(), 'node_modules', name)]) {
    try { return require(t); } catch (e) { /* try the next place */ }
  }
  console.error('Missing ' + name); process.exit(2);
}
const acorn = need('acorn');
const walk = need('acorn-walk');
const LIMIT = { fnLines: 60, depth: 4 };
const files = process.argv.slice(2);
const fails = [];
const warns = [];
const GLOBALS = new Set(('requestAnimationFrame cancelAnimationFrame addEventListener removeEventListener getComputedStyle '
  + 'matchMedia fetch Image URLSearchParams Map Set WeakMap Float32Array Float64Array Int32Array Int8Array Uint8Array '
  + 'Error Number String Boolean Object Array Math JSON Date Promise Symbol isFinite isNaN parseInt parseFloat').split(' '));

const configSrc = fs.readFileSync(path.join(path.dirname(files[0] || 'src/x'), 'config.js'), 'utf8');
const textKeys = new Set();
const textBlock = configSrc.slice(configSrc.indexOf('text: Object.freeze({'));
for (const m of textBlock.matchAll(/^\s{4}([a-zA-Z]+):/gm)) textKeys.add(m[1]);

// Perf event names (perf.js EVENTS): a markEvent name outside the list logs as '?' before a long frame.
const perfSrc = fs.readFileSync(path.join(path.dirname(files[0] || 'src/x'), 'perf.js'), 'utf8');
const evMatch = perfSrc.match(/const EVENTS = \[([^\]]*)\]/);
const eventNames = new Set(evMatch ? [...evMatch[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : []);
if (!evMatch) fails.push('perf.js: EVENTS list not found');

for (const file of files) checkFile(file);

function checkFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  const base = path.basename(file);
  const comments = [];
  let ast;
  try {
    ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, onComment: comments });
  } catch (e) {
    fails.push(`${base}: syntax error at line ${e.loc ? e.loc.line : '?'}: ${e.message}`);
    return;
  }
  const lines = code.split('\n');
  for (const c of comments) {
    const before = lines[c.loc.start.line - 1].slice(0, c.loc.start.column);
    if (before.trim() !== '') fails.push(`${base}: comment after code at line ${c.loc.start.line} (owner rule 20)`);
  }
  checkCalls(ast, base);
  checkDuplicates(ast, base);
  checkFunctions(ast, base);
  if (base !== 'materials.js') {
    walk.simple(ast, { NewExpression(n) {
      const c = n.callee;
      if (c.type === 'MemberExpression' && c.object.name === 'THREE' && /Material$/.test(c.property.name)) fails.push(`${base}: new THREE.${c.property.name} outside materials.js at line ${n.loc.start.line}`);
    } });
  }
  walk.simple(ast, { CallExpression(n) {
    if (n.callee.name === 't' && n.arguments[0] && n.arguments[0].type === 'Literal' && !textKeys.has(n.arguments[0].value)) fails.push(`${base}: t('${n.arguments[0].value}') has no CONFIG.text key at line ${n.loc.start.line}`);
    if (n.callee.name === 'markEvent' && n.arguments[0] && n.arguments[0].type === 'Literal' && !eventNames.has(n.arguments[0].value)) fails.push(`${base}: markEvent('${n.arguments[0].value}') is not in perf.js EVENTS at line ${n.loc.start.line}`);
    if (n.callee.name === 'setInterval') warns.push(`${base}: setInterval at line ${n.loc.start.line}`);
  } });
}

function checkCalls(ast, base) {
  const declared = new Set();
  const addPat = (p) => {
    if (!p) return;
    if (p.type === 'Identifier') declared.add(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach((q) => addPat(q.value || q.argument));
    else if (p.type === 'ArrayPattern') p.elements.forEach(addPat);
    else if (p.type === 'AssignmentPattern') addPat(p.left);
    else if (p.type === 'RestElement') addPat(p.argument);
  };
  walk.full(ast, (n) => {
    if (/^(FunctionDeclaration|ClassDeclaration|FunctionExpression|ClassExpression)$/.test(n.type) && n.id) declared.add(n.id.name);
    if (/Function/.test(n.type)) n.params.forEach(addPat);
    if (n.type === 'VariableDeclarator') addPat(n.id);
    if (n.type === 'CatchClause') addPat(n.param);
    if (/^Import(Default|Namespace)?Specifier$/.test(n.type)) declared.add(n.local.name);
  });
  walk.simple(ast, { CallExpression(c) {
    const nm = c.callee.type === 'Identifier' && c.callee.name;
    if (nm && !declared.has(nm) && !GLOBALS.has(nm) && !(nm in globalThis)) fails.push(`${base}: calls undefined function ${nm}() at line ${c.loc.start.line}`);
  } });
}

function checkDuplicates(ast, base) {
  const scopes = [ast];
  walk.full(ast, (n) => { if (/Function/.test(n.type) && n.body.type === 'BlockStatement') scopes.push(n.body); });
  for (const sc of scopes) {
    const seen = {};
    for (const raw of sc.body) {
      const st = raw.type === 'ExportNamedDeclaration' && raw.declaration ? raw.declaration : raw;
      let names = [];
      if (st.type === 'FunctionDeclaration') names = [st.id.name];
      if (st.type === 'VariableDeclaration') names = st.declarations.filter((d) => d.id.type === 'Identifier').map((d) => d.id.name);
      for (const nm of names) {
        if (seen[nm]) fails.push(`${base}: duplicate declaration "${nm}" at lines ${seen[nm]} and ${st.loc.start.line}`);
        else seen[nm] = st.loc.start.line;
      }
    }
  }
  walk.full(ast, (n) => {
    if (n.type !== 'ObjectExpression') return;
    const seen = {};
    for (const p of n.properties) {
      if (p.type !== 'Property' || p.computed) continue;
      const k = p.key.name ?? p.key.value;
      if (seen[k]) fails.push(`${base}: duplicate object key "${k}" at line ${p.loc.start.line}`);
      else seen[k] = 1;
    }
  });
}

function nestDepth(fn) {
  let max = 0;
  (function depth(node, d, elseIf) {
    if (!node || typeof node !== 'object') return;
    if (node !== fn && /Function/.test(node.type)) return;
    const nests = /^(If|For|ForIn|ForOf|While|DoWhile|Switch|Try)Statement$/.test(node.type) && !elseIf;
    const nd = nests ? d + 1 : d;
    if (nd > max) max = nd;
    for (const k in node) {
      if (k === 'loc') continue;
      const v = node[k];
      const chain = node.type === 'IfStatement' && k === 'alternate' && v && v.type === 'IfStatement';
      if (Array.isArray(v)) v.forEach((c) => depth(c, nd, false));
      else if (v && typeof v.type === 'string') depth(v, nd, chain);
    }
  })(fn.body, 0, false);
  return max;
}

function checkFunctions(ast, base) {
  walk.ancestor(ast, { Function(n, _s, anc) {
    if (n.body.type !== 'BlockStatement') return;
    const parent = anc[anc.length - 2];
    const name = (n.id && n.id.name) || (parent && parent.type === 'VariableDeclarator' && parent.id.name)
      || (parent && parent.type === 'Property' && (parent.key.name || parent.key.value)) || '(anonymous)';
    const len = n.loc.end.line - n.loc.start.line + 1;
    if (len > LIMIT.fnLines) fails.push(`${base}: function ${name} is ${len} lines (max ${LIMIT.fnLines}) at line ${n.loc.start.line}`);
    const d = nestDepth(n);
    if (d > LIMIT.depth) fails.push(`${base}: function ${name} nests ${d} levels (max ${LIMIT.depth}) at line ${n.loc.start.line}`);
  } });
}

const uniq = (a) => [...new Set(a)];
uniq(warns).forEach((x) => console.log('WARN  ' + x));
uniq(fails).forEach((x) => console.log('FAIL  ' + x));
console.log(`RESULT static ${fails.length ? 'FAIL' : 'PASS'}  files=${files.length} fails=${uniq(fails).length} warns=${uniq(warns).length}`);
process.exit(fails.length ? 1 : 0);
