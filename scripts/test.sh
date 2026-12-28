#!/usr/bin/env bash
# Runs the packages' own tests. Needs Blood 0.0.25 and clang.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/prepare.sh
blood test --engine native pkg/bless pkg/regex pkg/rsa pkg/wasm pkg/intl pkg/crypto pkg/compress pkg/brotli
