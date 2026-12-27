#!/usr/bin/env bash
# Runs programs with Nub (https://nubjs.com), which is told to use Bless as its Node, and compares what they print
# with what they did on Node. `--update` asks the `node` in the path again.
set -euo pipefail
cd "$(dirname "$0")"
nub=$PWD/.nub/node_modules/.bin/nub
if [[ $("$nub" --version 2>/dev/null) != *0.11.9 ]]; then
    npm install --silent --no-save --no-package-lock --prefix .nub @nubjs/nub@0.11.9
fi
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
}
if [[ ${1-} == --update ]]; then (all) >expected.txt; else (all) 2>&1 | diff expected.txt -; fi
[[ ${1-} == --update ]] || NODE_EXECUTABLE=$node ../command/watch.sh "$nub" watch
