#!/usr/bin/env bash
# Shared GitHub API helpers for CI/CD workflows. Source this file; it defines functions only.
#
# Why: `gh api PATH -f key=value` silently switches the request to POST, so a lookup
# such as `gh api repos/o/r/actions/runs -f head_sha=…` answers 404 "Not Found" even
# when the runs exist. Every read here forces --method GET, tells the failure classes
# apart (auth, permission, not found, validation, rate limit, server, network) and
# retries only the transient ones, with exponential backoff, jitter and a cap.

# gh_get PATH [-f key=value ...]  → prints the JSON body; non-zero on failure.
#   exit 2: 401 bad credentials       exit 3: 403 permission denied
#   exit 4: 404 not found              exit 5: 422 invalid request
#   exit 6: gave up on 429/5xx/network after GH_API_MAX_ATTEMPTS
gh_get() {
  local path="$1"; shift
  local max="${GH_API_MAX_ATTEMPTS:-6}" delay="${GH_API_BASE_DELAY:-2}" attempt=1
  local err code body
  err="$(mktemp)"
  while :; do
    if body="$(gh api --method GET "$path" "$@" 2>"$err")"; then
      rm -f "$err"
      printf '%s' "$body"
      return 0
    fi
    code="$(grep -oE 'HTTP [0-9]{3}' "$err" | tail -1 | cut -d' ' -f2)"
    case "$code" in
      401) echo "::error::GitHub API 401 (invalid or expired token) on GET $path" >&2; rm -f "$err"; return 2 ;;
      403)
        if ! grep -qiE 'rate limit|secondary rate' "$err"; then
          echo "::error::GitHub API 403 (token lacks permission) on GET $path: $(head -c 300 "$err")" >&2
          rm -f "$err"; return 3
        fi ;;
      404) echo "::error::GitHub API 404 on GET $path (wrong path, or the token cannot see it)" >&2; rm -f "$err"; return 4 ;;
      422) echo "::error::GitHub API 422 (invalid request) on GET $path: $(head -c 300 "$err")" >&2; rm -f "$err"; return 5 ;;
    esac
    if (( attempt >= max )); then
      echo "::error::GitHub API gave up after $attempt attempts on GET $path (last: ${code:-network}) $(head -c 300 "$err")" >&2
      rm -f "$err"; return 6
    fi
    local wait=$(( delay + RANDOM % (delay + 1) ))
    echo "GitHub API ${code:-network error} on GET $path; retry $attempt/$((max - 1)) in ${wait}s" >&2
    sleep "$wait"
    delay=$(( delay * 2 > 60 ? 60 : delay * 2 ))
    attempt=$(( attempt + 1 ))
  done
}

# run_state WORKFLOW_PATH SHA [EVENT] [BRANCH]
# → "missing" or "<status>:<conclusion>#<run id>" for the newest matching run.
# EVENT and BRANCH default to push/main to preserve existing deployment callers.
run_state() {
  local wf="$1" sha="$2" event="${3:-push}" branch="${4:-main}" json
  json="$(gh_get "repos/$GITHUB_REPOSITORY/actions/runs" \
    -f head_sha="$sha" -f event="$event" -f branch="$branch" -f per_page=100)" || return $?
  jq -r --arg p "$wf" --arg s "$sha" --arg e "$event" --arg b "$branch" --arg r "$GITHUB_REPOSITORY" '
    [.workflow_runs[]
      | select(.path == $p and .head_sha == $s and .event == $e
               and .head_branch == $b and .repository.full_name == $r)]
    | sort_by(.created_at, .run_attempt)
    | if length == 0 then "missing"
      else (.[-1] | "\(.status):\(.conclusion // "")#\(.id)") end' <<<"$json"
}

# wait_for_run WORKFLOW_PATH SHA DEADLINE_SECONDS [EVENT] [BRANCH]
# → 0 when that matching run succeeds. Polls every GH_POLL_INTERVAL seconds (default 20).
wait_for_run() {
  local wf="$1" sha="$2" deadline=$(( SECONDS + $3 ))
  local event="${4:-push}" branch="${5:-main}" state rc
  while :; do
    state="$(run_state "$wf" "$sha" "$event" "$branch")" || {
      rc=$?
      echo "::error::Cannot read runs of $wf (exit $rc)"
      return "$rc"
    }
    echo "$wf @ ${sha:0:12}: $state"
    case "$state" in
      completed:success#*) return 0 ;;
      completed:*) echo "::error::$wf did not pass for $sha ($state)"; return 1 ;;
    esac
    if (( SECONDS >= deadline )); then
      echo "::error::Timed out waiting for $wf on $sha (last state: $state)"
      return 1
    fi
    sleep "${GH_POLL_INTERVAL:-20}"
  done
}
