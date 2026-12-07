// Checks that every repo path named in docs/tracking/CONTEXT-MAP.md exists.
// Usage: node tools/check-context-map.cjs   Paths are the backticked words with a slash or a
// file extension; ones holding <placeholders> are skipped.
const fs = require('fs');

const map = fs.readFileSync('docs/tracking/CONTEXT-MAP.md', 'utf8');
const paths = [...map.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]).filter((p) => /[/.]/.test(p) && !p.includes('<') && !p.startsWith('node '));
const missing = [...new Set(paths)].filter((p) => !fs.existsSync(p.replace(/\/$/, '')));
missing.forEach((p) => console.log('FAIL  missing path: ' + p));
console.log(`RESULT context-map ${missing.length ? 'FAIL' : 'PASS'}  ${new Set(paths).size - missing.length} of ${new Set(paths).size} paths exist`);
process.exit(missing.length ? 1 : 0);
