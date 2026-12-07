// Mutation checks: plants one fault per run in a copy of src/, builds it to
// out/mut/<name>.html and runs the named check on it. A mutation is caught when the
// check fails. Prints one line per mutation and a RESULT line (N of N caught).
// Usage: node tools/mutate.cjs tools/mutations-3a1.json [name,name]
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const only = process.argv[3] ? process.argv[3].split(',') : null;
const root = process.cwd();
const out = path.join(root, 'out', 'mut');
fs.mkdirSync(out, { recursive: true });
let caught = 0;
let ran = 0;

for (const m of list) {
  if (only && !only.includes(m.name)) continue;
  ran++;
  const src = path.join(out, 'src');
  fs.rmSync(src, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'src'), src, { recursive: true });
  const file = path.join(src, m.file);
  const text = fs.readFileSync(file, 'utf8');
  const hits = text.split(m.from).length - 1;
  if (hits !== 1) {
    console.log(`BROKEN  ${m.name}: pattern found ${hits} times in ${m.file}`);
    continue;
  }
  fs.writeFileSync(file, text.replace(m.from, () => m.to));
  const html = path.join(out, m.name + '.html');
  const b = spawnSync('node', ['-e', `
    const { buildSync } = require('esbuild');
    const fs = require('fs');
    const r = buildSync({ entryPoints: [${JSON.stringify(path.join(src, 'main.js'))}], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'eof' });
    const code = r.outputFiles[0].text.replace(/<\\/script/gi, '<\\\\/script');
    const page = fs.readFileSync('index.html', 'utf8');
    fs.writeFileSync(${JSON.stringify(html)}, page.replace('<script>/*BUNDLE*/</script>', () => '<script>' + code + '</script>'));
  `], { cwd: root, encoding: 'utf8' });
  if (b.status !== 0) {
    console.log(`BROKEN  ${m.name}: build failed ${b.stderr.split('\n')[0]}`);
    continue;
  }
  const args = [path.join('tools', m.check), html].concat(m.args || []);
  const r = spawnSync('node', args, { cwd: root, encoding: 'utf8', timeout: 900000 });
  const fails = (r.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(6, 80));
  if (r.status === 2) console.log(`  runner error: ${(r.stderr || '').trim().split('\n')[0]}`);
  const ok = r.status === 1 && fails.length > 0;
  if (ok) caught++;
  console.log(`${ok ? 'CAUGHT' : 'MISSED'}  ${m.name}${ok ? '  by: ' + fails[0] : '  exit ' + r.status}`);
}
console.log(`RESULT mutations ${caught === ran ? 'PASS' : 'FAIL'}  ${caught} of ${ran} caught`);
process.exit(caught === ran ? 0 : 1);
