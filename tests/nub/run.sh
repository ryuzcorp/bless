#!/usr/bin/env bash
# Runs programs with Nub (https://nubjs.com), which is told to use Bless as its Node, and compares what they print
# with what they did on Node. `--update` asks the `node` in the path again.
set -euo pipefail
cd "$(dirname "$0")"
nub=$(command -v nub)
node=$(command -v node) home=$(mktemp -d)
trap 'rm -rf "$home"' EXIT
[[ ${1-} == --update ]] || node=$(realpath ../../bin/bless)
mkdir -p "$home/.config/nub"
echo "{ \"nodeExecutable\": \"$node\" }" >"$home/.config/nub/nub.jsonc"

all() {
    cd programs
    export HOME=$home PATH=$(dirname "$(command -v node)"):/usr/bin:/bin ASKED=yes
    unset XDG_CONFIG_HOME NODE_EXECUTABLE
    "$nub" start.ts a b
    "$nub" features.tsx
    "$nub" threads.ts
    "$nub" child.ts
    "$nub" run --silent start
    "$nub" -p '1 + 1 as number'
    # As tsx starts its programs.
    NODE_OPTIONS="--import ./lib/first.mjs" "$nub" child.ts
}
if [[ ${1-} == --update ]]; then (all) >expected.txt; else (all) 2>&1 | diff expected.txt -; fi
[[ ${1-} == --update ]] || NODE_EXECUTABLE=$node ../command/watch.sh "$nub" watch
