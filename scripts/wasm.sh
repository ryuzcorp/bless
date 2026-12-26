#!/usr/bin/env bash
# Builds bin/bless.wasm, for js/guest/bless.mjs. Needs what scripts/build.sh does, and `wasm-ld` (part of lld).
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/prepare.sh
blood build guest --target wasm32-unknown-unknown --emit cdylib -o bin/bless.wasm
