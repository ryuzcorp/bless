#!/usr/bin/env bash
# Checks and lints every package. Needs Blood 0.0.25 and clang.
set -euo pipefail
cd "$(dirname "$0")/.."
# Nothing here may say where it was made.
if git grep --untracked -nIE '/(home|Users)/[A-Za-z]'; then echo "the path of a home folder, see above" >&2; exit 1; fi
./scripts/prepare.sh
blood check
# A warning fails, advice does not. The packages that came from elsewhere keep their own style.
blood lint command guest embed wasm intl crypto compress wasm_spec test262
