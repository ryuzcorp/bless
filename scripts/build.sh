#!/usr/bin/env bash
# Builds bin/bless. Needs Blood 0.0.22, clang and git.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -e pkg/intl/data.blood ]] || ./scripts/intl/data.sh
blood pkg fetch
./scripts/js.sh
blood build command.main -o bin/bless
