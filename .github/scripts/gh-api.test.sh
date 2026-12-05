#!/usr/bin/env bash
# Self-test of .github/scripts/gh-api.sh against the real GitHub API (read-only).
# Select successful fixtures from the live workflow history instead of pinning an expiring SHA.
set -Euo pipefail
cd "$(dirname "$0")/../.." || exit 1
source .github/scripts/gh-api.sh
export GH_POLL_INTERVAL=1 GH_API_BASE_DELAY=1
fail=0
check() { # name expected-pattern actual
  # shellcheck disable=SC2053 # $2 is a glob pattern on purpose
  if [[ "$3" == $2 ]]; then echo "ok   - $1 ($3)"; else echo "FAIL - $1: expected $2, got $3"; fail=1; fi
}

latest_successful_run() {
  local workflow="$1" json
  json="$(gh_get "repos/$GITHUB_REPOSITORY/actions/workflows/$workflow/runs" \
    -f status=success -f per_page=100)" || return $?
  jq -er '
    [.workflow_runs[]
      | select(.status == "completed" and .conclusion == "success"
               and (.head_sha | type == "string")
               and (.event | type == "string")
               and (.head_branch | type == "string"))]
    | sort_by(.created_at, .run_attempt)
    | if length == 0 then error("no successful workflow run available as a test fixture")
      else (.[-1] | [.head_sha, .event, .head_branch] | @tsv) end' <<<"$json"
}

B3_WORKFLOW=.github/workflows/b3-tenant-isolation-candidate.yml
B4_WORKFLOW=.github/workflows/b4-verification.yml
b3_fixture="$(latest_successful_run "$(basename "$B3_WORKFLOW")")" || exit 1
b4_fixture="$(latest_successful_run "$(basename "$B4_WORKFLOW")")" || exit 1
IFS=$'\t' read -r B3_SHA B3_EVENT B3_BRANCH <<<"$b3_fixture"
IFS=$'\t' read -r B4_SHA B4_EVENT B4_BRANCH <<<"$b4_fixture"

check "B3 run of a known successful commit" 'completed:success#*' \
  "$(run_state "$B3_WORKFLOW" "$B3_SHA" "$B3_EVENT" "$B3_BRANCH")"
check "B4 run of a known successful commit" 'completed:success#*' \
  "$(run_state "$B4_WORKFLOW" "$B4_SHA" "$B4_EVENT" "$B4_BRANCH")"
check "unknown commit has no run" 'missing' \
  "$(run_state "$B4_WORKFLOW" 0000000000000000000000000000000000000000)"

gh_get "repos/$GITHUB_REPOSITORY/actions/runs/1" >/dev/null 2>&1
check "404 is reported as 404" '4' "$?"
GH_API_MAX_ATTEMPTS=1 gh_get "repos/$GITHUB_REPOSITORY/commits/not-a-sha" >/dev/null 2>&1
check "422 is reported as 422" '5' "$?"

# The defect this helper exists for: -f fields must not turn a read into a POST.
body="$(gh_get "repos/$GITHUB_REPOSITORY/contents/scripts/deploy-docker.sh" -f ref="$B4_SHA")"
check "GET with -f fields reads the file" 'ok' \
  "$([[ "$(jq -r .type <<<"$body")" == file ]] && echo ok || echo no)"

wait_for_run "$B4_WORKFLOW" "$B4_SHA" 30 "$B4_EVENT" "$B4_BRANCH" >/dev/null
check "wait_for_run returns on success" '0' "$?"
wait_for_run "$B4_WORKFLOW" 0000000000000000000000000000000000000000 2 >/dev/null 2>&1
check "wait_for_run times out" '1' "$?"

exit "$fail"
