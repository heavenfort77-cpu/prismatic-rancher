// Archive-completeness check (token diet step 2): nothing trimmed from a file is lost.
// Usage: node tools/check-archive.cjs <original> <trimmed> <archive>...
// Every heading, list item and table row of the original must appear verbatim in the
// trimmed file or in one of the archives. Exit 1 and list the missing lines otherwise.
const fs = require('fs');

const [orig, trimmed, ...archives] = process.argv.slice(2);
if (!orig || !trimmed || archives.length === 0) {
  console.error('usage: node tools/check-archive.cjs <original> <trimmed> <archive>...');
  process.exit(2);
}
const keep = new Set();
for (const f of [trimmed, ...archives]) for (const line of fs.readFileSync(f, 'utf8').split('\n')) keep.add(line.trim());
const checked = fs.readFileSync(orig, 'utf8').split('\n').map((l) => l.trim()).filter((l) => /^(#|-|\||\d+\.)/.test(l));
const missing = checked.filter((l) => !keep.has(l));
missing.forEach((l) => console.log('FAIL  missing: ' + l.slice(0, 120)));
console.log(`RESULT archive ${missing.length ? 'FAIL' : 'PASS'}  ${checked.length - missing.length} of ${checked.length} lines kept`);
process.exit(missing.length ? 1 : 0);
