#!/usr/bin/env bash
# CI-only: acquire trusted, immutable fixtures for both browser jobs.
# Never use the PR branch, a mutable tag, or the candidate as a fallback.
set -euo pipefail
: "${RUNNER_TEMP:?Set RUNNER_TEMP to an empty writable location}"
v15=54075987c4e3a7fc8585ed8c00ce3ac96c40fd63
v16=fd3d17f6a5deee17ca1f249f8a251d353174d9a1

if ! git fetch --no-tags --no-recurse-submodules --depth=1 origin "$v15" "$v16"; then
  echo "::error::Cannot fetch pinned v15 ($v15) and v16 ($v16) from origin. Restore the historical commits before releasing." >&2
  exit 1
fi

stage() {
  local commit=$1 expected_tree=$2 output=$3
  if [[ "$(git rev-parse --verify "$commit:dist")" != "$expected_tree" ]]; then
    echo "::error::Unexpected dist tree at $commit. Check the release pins." >&2
    exit 1
  fi
  # Fail on a non-empty or stale target rather than mixing two versions.
  mkdir "$output"
  git archive "$commit" dist | tar -x -C "$output"
}
stage "$v15" 209a3575de4608cd5d319d8c77198ab56176d3ab "$RUNNER_TEMP/vuon-v15"
stage "$v16" fcb08467ca21eb85f57aefd08a14feff89a61d52 "$RUNNER_TEMP/vuon-v16-rollback"
