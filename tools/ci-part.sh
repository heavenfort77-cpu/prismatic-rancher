#!/bin/sh
# One part of the full check run, the same here and on a GitHub runner. Builds once, runs each item
# of the part, and prints its RESULT, time and failing lines as GitHub annotations (read back
# through the API, so a run needs no write access).
# Usage: sh tools/ci-part.sh <n>      line n of tools/ci-parts.txt (items separated by spaces)
#        sh tools/ci-part.sh item...  the items named
# An item is static, perf (the fps check: real graphics chip), minimap-phone, mut:<k>:<n> (every n-th
# fault, from the k-th, of the list named in tools/ci-faults.txt), or a check's name. Logic checks
# run in fast mode (tools/fast.cjs); fps and visual checks run at normal speed.
case "$1" in
  [0-9]*) ITEMS=$(sed -n "${1}p" tools/ci-parts.txt) ;;
  *) ITEMS="$*" ;;
esac
NODE_OPTIONS="--require $PWD/tools/fast.cjs"
export NODE_OPTIONS
mkdir -p out/ci
fail=0
one() {
  item="$1"
  shift
  log="out/ci/$(echo "$item" | tr ':' '_').log"
  s=$(date +%s)
  "$@" > "$log" 2>&1
  code=$?
  e=$(date +%s)
  [ $code -ne 0 ] && fail=1
  cat "$log"
  result=$(grep -E '^RESULT' "$log" | tail -1)
  echo "::notice::$item $((e - s)) s exit $code ${result:-no RESULT line}"
  [ $code -ne 0 ] && grep -E '^FAIL|^MISSED|^BROKEN|runner error' "$log" | head -6 | cut -c1-300 | sed "s/^/::error::$item: /"
  return 0
}
one build npm run build
for i in $ITEMS; do
  case "$i" in
    static)
      one static node tools/check-static.cjs src/*.js
      one hot node tools/check-hot.cjs src/*.js
      one context-map node tools/check-context-map.cjs ;;
    runtime) one runtime node tools/check-runtime.cjs dist/index.html out/runtime ;;
    minimap-phone) one minimap-phone node tools/check-minimap.cjs dist/index.html phone ;;
    perf) one perf node tools/bot-perf.cjs dist/index.html --gpu ;;
    mut:*)
      f="tools/$(cat tools/ci-faults.txt)"
      k=$(echo "$i" | cut -d: -f2)
      n=$(echo "$i" | cut -d: -f3)
      names=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1])).filter((m,j)=>j%process.argv[3]==process.argv[2]).map(m=>m.name).join(','))" "$f" "$k" "$n")
      one "$i" node tools/mutate.cjs "$f" "$names" ;;
    *) one "$i" node "tools/check-$i.cjs" dist/index.html ;;
  esac
done
[ $fail -eq 0 ] && grep -h -E '^(hub|race3|heavy10|heap growth|long|side|machine)' out/ci/perf.log 2>/dev/null | cut -c1-200 | sed 's/^/::notice::/'
exit $fail
