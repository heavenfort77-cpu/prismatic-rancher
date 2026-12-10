# Pushes HEAD to ci/run, waits for the six Linux jobs (add "mac" to wait for the Mac fps job too),
# and prints every FAIL line. Usage: sh tools/ci-run.sh [mac]
R=repos/heavenfort77-cpu/prismatic-rancher
git -c push.negotiate=true push -f origin HEAD:refs/heads/ci/run 2>&1 | tail -1
SHA=$(git rev-parse HEAD)
for i in $(seq 110); do
  sleep 8
  ID=$(gh api "$R/actions/runs?branch=ci/run&per_page=5" --jq ".workflow_runs[]|select(.head_sha==\"$SHA\")|.id" | head -1)
  [ -z "$ID" ] && continue
  N=$(gh api "$R/actions/runs/$ID/jobs?per_page=30" --jq '.jobs|length')
  [ "$N" -lt 7 ] && continue
  LEFT=$(gh api "$R/actions/runs/$ID/jobs?per_page=30" --jq '[.jobs[]|select(.conclusion!="skipped")|select(.status!="completed")|.name]|join(" ")')
  case "$LEFT" in *linux*) continue;; esac
  [ "$1" = mac ] && [ -n "$LEFT" ] && continue
  break
done
gh api "$R/actions/runs/$ID" --jq '"run \(.run_number) \(.head_sha[0:7]) \(.status) \(.conclusion)"'
gh api "$R/actions/runs/$ID/jobs?per_page=30" --jq '.jobs[]|select(.conclusion!="skipped")|[.id,.name,.status,.conclusion]|@tsv'
for j in $(gh api "$R/actions/runs/$ID/jobs?per_page=30" --jq '.jobs[]|select(.conclusion!="skipped")|.id'); do
  gh api "$R/check-runs/$j/annotations" --jq '.[]|select(.message|test("FAIL"))|.message'
done
