#!/usr/bin/env bash
set -euo pipefail

fail() {
  printf 'test-browser: %s\n' "$1" >&2
  exit 1
}

loader=$1
cache=$2
image=$3
shift 3

# GNU Make drops leading whitespace and collapses repeated assignments.
# Reject ambiguous or inherited filters before passing anything to Docker.
mapfile -d '' -t argv < "/proc/$PPID/cmdline" || fail 'cannot verify Make arguments in procfs'
(( ${#argv[@]} >= 2 )) || fail 'cannot verify Make arguments in procfs'
options=()
seen=' '
for arg in "${argv[@]:1}"; do
  [[ $arg == -* || $arg != *=* ]] && continue
  key=${arg%%=*}
  [[ $key =~ ^[a-z]+$ && " $BROWSER_KEYS " == *" $key "* && $seen != *" $key "* ]] ||
    fail 'unknown or repeated argument. Use make test-browser list=1'
  var=BROWSER_$key
  [[ -n ${!var} && ${!var} == "${arg#*=}" ]] ||
    fail "empty or altered $key. Use make test-browser list=1"
  seen+="$key "
  options+=(-e "$var")
done
for key in $BROWSER_KEYS; do
  [[ $seen == *" $key "* ]] ||
    fail 'clear MAKEFLAGS and GNUMAKEFLAGS, then use make test-browser list=1'
done

if ! preflight=$(sh "$loader" cli --offline doctor . 2>&1); then
  printf '%s\n' "$preflight" >&2
  fail 'prepare the local environment with make visual-setup.'
fi
[[ -d $cache ]] || fail 'Chromium cache missing. Run make visual-setup.'

container=(docker run --pull=never "$@" -v "$cache:/ms-playwright:ro")
if [[ $seen != *' list '* ]]; then
  reports=.artifacts/test-browser
  for dir in .artifacts "$reports"; do
    [[ ! -L $dir ]] || fail "refusing symbolic link at $dir"
    mkdir -p "$dir"
  done
  pending=$(mktemp -d "$reports/.XXXXXXXXXXXXXXXX")
  trap 'rm -rf -- "$pending"' EXIT
  id=${pending##*/.}
  options+=(-e "BROWSER_RUN=$id" -v "$PWD/$pending:/result")
fi

status=0
"${container[@]}" "${options[@]}" "$image" sh -c '
  if ! node scripts/visual-ready.mjs; then
    echo "test-browser: prepare the local environment with make visual-setup." >&2
    exit 1
  fi
  exec node test/browser/run.mjs' || status=$?

case $status in
  0)
    if [[ $seen != *' list '* ]]; then
      [[ -f $pending/passed && ! -L $pending/passed && ! -e $pending/report.json ]] ||
        fail 'INCOMPLETE run. Missing or inconsistent completion marker'
      summary=$(< "$pending/passed")
      [[ $summary == *" PASSED run=$id "* ]] || fail 'INCOMPLETE run. Invalid completion marker'
      printf '%s\n' "$summary"
    fi
    ;;
  10)
    # Only ordinary scenario failures can publish a replay. Validate the
    # closed container's result again through the read-only workspace.
    [[ -n ${pending:-} && ! -L $pending && -d $pending && ! -e $pending/passed ]] ||
      fail 'INCOMPLETE run. Missing or inconsistent failure result'
    summary=$("${container[@]}" "$image" node test/browser/verify-report.mjs "$id") ||
      fail 'INCOMPLETE run. Invalid failure report'
    mv -T -n -- "$pending" "$reports/$id"
    [[ ! -e $pending ]] || fail 'run identifier collision'
    printf '%s\n' "$summary"
    printf 'Replay failures with make test-browser failed=%s\n' "$id" >&2
    ;;
  125) fail 'check the local container environment with make visual-setup.' ;;
  *) printf 'test-browser: INCOMPLETE (exit %s)\n' "$status" >&2 ;;
esac
exit "$status"
