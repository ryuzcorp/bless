#!/usr/bin/env bash
# Builds bin/bless. Needs Blood 0.0.30, clang and git.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/prepare.sh
# Blood links by itself otherwise, without the wrapper.
BLOOD_CC=$PWD/scripts/cc/clang-bless BLOOD_DIRECT_LD=0 blood build command.main -o bin/bless
