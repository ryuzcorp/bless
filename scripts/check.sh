#!/usr/bin/env bash
# Checks and tests every package. Needs Blood 0.0.22 and clang.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/intl/data.sh
blood pkg fetch
./scripts/js.sh
blood check
# A warning fails, advice does not. The packages that came from elsewhere keep their own style.
blood lint command guest embed wasm intl crypto compress wasm_spec test262
blood test --engine native pkg/bless pkg/regex pkg/rsa pkg/wasm pkg/intl pkg/crypto pkg/compress
