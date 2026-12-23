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

# An operand such as the file in "-W list=1" cannot prove that a filter
# was passed explicitly. GNU Make accepts short clusters and long prefixes.
takes_operand() {
  local option
  [[ $1 =~ ^-[^-CEfIoW]*[CEfIoW]$ ]] && return 0
  [[ $1 == --?* ]] || return 1
  for option in --directory --eval --file --makefile --include-dir --old-file \
                --assume-old --what-if --new-file --assume-new --jobserver-auth --jobserver-fds; do
    [[ $option == "$1"* ]] && return 0
  done
  return 1
}

# GNU Make drops leading whitespace and collapses repeated assignments.
# Reject ambiguous or inherited filters before passing anything to Docker.
mapfile -d '' -t argv < "/proc/$PPID/cmdline" || fail 'cannot verify Make arguments in procfs'
(( ${#argv[@]} >= 2 )) || fail 'cannot verify Make arguments in procfs'
options=()
seen=' '
for ((i = 1; i < ${#argv[@]}; ++i)); do
  arg=${argv[i]}
  if [[ $arg == -* ]]; then
    # GNU Make can consume -list=1 as -l and -workers=1 as -w -o.
    for key in $BROWSER_OPTIONS; do
      [[ $arg != "-$key"* && $arg != "--$key"* ]] ||
        fail 'pass options without dashes. Use make test-browser list=1'
    done
    if takes_operand "$arg"; then
      (( ++i ))
      [[ ${argv[i]-} != *=* ]] ||
        fail 'ambiguous option operand. Pass filters directly with make test-browser list=1'
    fi
    continue
  fi
  [[ $arg == *=* ]] || continue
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

# A Docker child can report unlimited CPU under a restricted outer cgroup.
# Restrict concurrency to the measured host profile, including parent quotas.
parallel_profile() {
  local line path cpu period memory cpu_known=0 memory_known=0
  read -r line < /proc/self/cgroup || return 1
  [[ $line == 0::/* ]] || return 1
  path=/sys/fs/cgroup${line#0::}
  path=${path%/}
  while [[ $path == /sys/fs/cgroup* ]]; do
    [[ -d $path ]] || return 1
    if [[ -e $path/cpu.max ]]; then
      read -r cpu period < "$path/cpu.max" || return 1
      if [[ $cpu != max ]]; then
        (( period > 0 && cpu >= 8 * period )) || return 1
        cpu_known=1
      fi
    fi
    if [[ -e $path/memory.max ]]; then
      read -r memory < "$path/memory.max" || return 1
      if [[ $memory != max ]]; then
        (( memory >= 16 * 1024 ** 3 )) || return 1
        memory_known=1
      fi
    fi
    path=${path%/*}
  done
  (( cpu_known && memory_known ))
}

if parallel_profile; then
  options+=(-e BROWSER_PROFILE=1)
fi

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
  0|10)
    if [[ $seen == *' list '* ]]; then
      exit "$status"
    fi
    # Check the final balance through the read-only mount after the runner
    # exits. Only ordinary scenario failures can publish a replay.
    summary=$("${container[@]}" "$image" node test/browser/verify-report.mjs "$id" "$status") ||
      fail 'INCOMPLETE run. Missing or inconsistent browser result'
    if (( status == 10 )); then
      mv -T -n -- "$pending" "$reports/$id"
      [[ ! -e $pending ]] || fail 'run identifier collision'
      printf 'Replay failures with make test-browser failed=%s\n' "$id" >&2
    fi
    printf '%s\n' "$summary"
    ;;
  125) fail 'check the local container environment with make visual-setup.' ;;
  *) printf 'test-browser: INCOMPLETE (exit %s)\n' "$status" >&2 ;;
esac
exit "$status"
