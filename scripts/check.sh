#!/usr/bin/env bash
# Checks and lints every package. Needs Blood 0.0.22 and clang.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/prepare.sh
blood check
# A warning fails, advice does not. The packages that came from elsewhere keep their own style.
blood lint command guest embed wasm intl crypto compress wasm_spec test262
