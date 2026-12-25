#!/usr/bin/env bash
# Runs programs with Nub (https://nubjs.com), which finds Bless where it looks for Node, and compares what they print
# with what they did on Node. `--update` asks the `node` in the path again.
set -euo pipefail
cd "$(dirname "$0")"
nub=$PWD/.nub/node_modules/.bin/nub
if [[ ! -x $nub ]]; then
    npm install --silent --no-save --no-package-lock --prefix .nub @nubjs/nub@0.11.8
fi
node=$(dirname "$(command -v node)") home=$(mktemp -d)
trap 'rm -rf "$home"' EXIT
mkdir "$home/bin"
ln -s "$PWD/../../bin/bless" "$home/bin/node"
[[ ${1-} == --update ]] || node=$home/bin

all() {
    cd programs
    export HOME=$home PATH=$node:/usr/bin:/bin ASKED=yes
    "$nub" start.ts a b
    "$nub" features.tsx
    "$nub" threads.ts
    "$nub" run --silent start
    "$nub" -p '1 + 1 as number'
}
if [[ ${1-} == --update ]]; then (all) >expected.txt; else (all) 2>&1 | diff expected.txt -; fi
