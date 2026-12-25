#!/usr/bin/env bash
# Runs Bless as WebAssembly, in Node and in Bless itself. Needs bin/bless and bin/bless.wasm.
set -euo pipefail
cd "$(dirname "$0")"
for engine in node ../../bin/bless; do diff expected.txt <("$engine" test.mjs) || { echo "^ in $engine"; exit 1; }; done
