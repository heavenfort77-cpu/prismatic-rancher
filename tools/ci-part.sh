#!/bin/sh
# One part of the gate run on a GitHub runner: builds, runs the part, reports its RESULT and
# failing lines as annotations. Usage: sh tools/ci-part.sh <part>. A part is static, perf, layout,
# mut:<k>:<n> (every n-th fault from the k-th of the list named in tools/ci-faults.txt), or the
# names of checks joined by +.
P="$1"
mkdir -p out
LOG=out/ci.log
: > "$LOG"
fail=0
run() { echo "=== $*" >> "$LOG"; "$@" >> "$LOG" 2>&1 || fail=1; }
run npm run build
case "$P" in
  static)
    run node tools/check-static.cjs src/*.js
    run node tools/check-hot.cjs src/*.js
    run node tools/check-context-map.cjs
    run node tools/check-runtime.cjs dist/index.html out/runtime ;;
  perf) run node tools/bot-perf.cjs dist/index.html ;;
  layout)
    run node tools/check-layout.cjs dist/index.html
    run node tools/check-minimap.cjs dist/index.html
    run node tools/check-minimap.cjs dist/index.html phone ;;
  mut:*)
    f="tools/$(cat tools/ci-faults.txt)"
    k=$(echo "$P" | cut -d: -f2)
    n=$(echo "$P" | cut -d: -f3)
    names=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1])).filter((m,i)=>i%process.argv[3]==process.argv[2]).map(m=>m.name).join(','))" "$f" "$k" "$n")
    run node tools/mutate.cjs "$f" "$names" ;;
  *) for c in $(echo "$P" | tr '+' ' '); do run node "tools/check-$c.cjs" dist/index.html; done ;;
esac
cat "$LOG"
grep -E "^RESULT|^(heap growth|race3|heavy10)" "$LOG" | cut -c1-200 | sed 's/^/::notice::/'
grep -E "^FAIL|^MISSED|^BROKEN|runner error" "$LOG" | head -8 | cut -c1-300 | sed 's/^/::error::/'
exit $fail
