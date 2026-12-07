// Hot-code check (perf skill section 2.1). Usage: node tools/check-hot.cjs src/*.js
// Every function with a `// HOT` comment on the line above it is per-frame or per-event
// code. FAIL on anything in its body that allocates or walks the scene: new, array or
// object literals, closures, template strings, string concatenation, spread, clone,
// traverse, getObjectByName, filter/map/sort/concat/slice/reduce, audio-node creation,
// createElement, innerHTML, getBoundingClientRect, matchMedia, style or textContent writes.
// An allowed exception has `// HOT-OK: <reason>` on the line directly above it.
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
const BAD_CALLS = /^(clone|traverse|traverseVisible|getObjectByName|filter|map|sort|concat|slice|reduce|flatMap|createGain|createBiquadFilter|createWaveShaper|createBuffer|createBufferSource|createOscillator|createElement|getBoundingClientRect|matchMedia|querySelector|querySelectorAll|getElementById)$/;
const fails = [];
let hotCount = 0;

for (const file of process.argv.slice(2)) checkFile(file);

function checkFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  const base = path.basename(file);
  const lines = code.split('\n');
  const comments = [];
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, onComment: comments });
  const hotLines = new Set(comments.filter((c) => c.type === 'Line' && c.value.trim() === 'HOT').map((c) => c.loc.start.line));
  const okLines = new Set(comments.filter((c) => c.type === 'Line' && /^\s*HOT-OK:\s*\S/.test(c.value)).map((c) => c.loc.start.line + 1));
  walk.full(ast, (n) => {
    if (!/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)) return;
    const prev = n.loc.start.line - 1;
    const isHot = hotLines.has(prev) || (lines[prev - 1] || '').trim().startsWith('export') && hotLines.has(prev);
    if (!isHot) return;
    hotCount++;
    scanBody(n, base, okLines);
  });
  for (const ln of hotLines) {
    const next = (lines[ln] || '').trim();
    if (!/^(export\s+)?(async\s+)?function\b/.test(next)) fails.push(`${base}: // HOT at line ${ln} is not directly above a function`);
  }
}

function flag(base, node, okLines, what) {
  if (okLines.has(node.loc.start.line)) return;
  fails.push(`${base}: line ${node.loc.start.line}: ${what}`);
}

function scanBody(fn, base, okLines) {
  walk.full(fn.body, (n) => {
    switch (n.type) {
      case 'NewExpression': flag(base, n, okLines, 'new ' + (n.callee.name || (n.callee.property && n.callee.property.name) || '?')); break;
      case 'ArrayExpression': flag(base, n, okLines, 'array literal'); break;
      case 'ObjectExpression': flag(base, n, okLines, 'object literal'); break;
      case 'ArrowFunctionExpression':
      case 'FunctionExpression': flag(base, n, okLines, 'closure'); break;
      case 'TemplateLiteral': flag(base, n, okLines, 'template string'); break;
      case 'SpreadElement': flag(base, n, okLines, 'spread'); break;
      case 'BinaryExpression':
        if (n.operator === '+' && (isStr(n.left) || isStr(n.right))) flag(base, n, okLines, 'string concatenation');
        break;
      case 'CallExpression': {
        const p = n.callee.property && n.callee.property.name;
        if (p && BAD_CALLS.test(p)) flag(base, n, okLines, '.' + p + '()');
        break;
      }
      case 'AssignmentExpression': {
        const t = n.left;
        if (t.type !== 'MemberExpression') break;
        if (t.property.name === 'innerHTML' || t.property.name === 'textContent') flag(base, n, okLines, t.property.name + ' write');
        if (t.object.type === 'MemberExpression' && t.object.property.name === 'style') flag(base, n, okLines, 'style write');
        break;
      }
      default:
    }
  });
}

function isStr(n) { return n.type === 'Literal' && typeof n.value === 'string'; }

[...new Set(fails)].forEach((x) => console.log('FAIL  ' + x));
console.log(`RESULT hot ${fails.length ? 'FAIL' : 'PASS'}  hot-functions=${hotCount} fails=${new Set(fails).size}`);
process.exit(fails.length ? 1 : 0);
