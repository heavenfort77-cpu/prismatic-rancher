#!/bin/sh
# Full gate run on one bundle, one gate at a time (rule 15: small machine). Owner rule 9: the
# list was typed out by hand every batch. Usage: sh tools/run-gates.sh <mutations-file> <log>
# Builds first, prints every check's output to the log and a summary of RESULT lines at the end.
MUT="$1"
LOG="${2:-out/gates.log}"
mkdir -p out
: > "$LOG"
run() { echo "=== $*" >> "$LOG"; "$@" >> "$LOG" 2>&1; echo "exit $?" >> "$LOG"; }
run npm run build
md5sum dist/index.html >> "$LOG"
run node tools/check-static.cjs src/*.js
run node tools/check-hot.cjs src/*.js
run node tools/check-runtime.cjs dist/index.html out/runtime
for c in hunt barn feed shop bounty breed sustain toot trim crops treats kettle worker away machine troll orc caverns sonic volcano elder rodeo lead book guide race meet; do
  run node tools/check-$c.cjs dist/index.html
done
run node tools/check-layout.cjs dist/index.html
run node tools/check-minimap.cjs dist/index.html
run node tools/check-minimap.cjs dist/index.html phone
run node tools/check-context-map.cjs
[ -n "$MUT" ] && run node tools/mutate.cjs "$MUT"
run node tools/bot-perf.cjs dist/index.html
md5sum dist/index.html >> "$LOG"
echo "--- summary"
grep -E "^RESULT|^md5|index.html$|^runner error" "$LOG"
