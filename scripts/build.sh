#!/usr/bin/env bash
# Builds bin/bless. Needs Blood 0.0.22, clang and git.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/prepare.sh
blood build command.main -o bin/bless
