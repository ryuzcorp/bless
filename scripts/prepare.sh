#!/usr/bin/env bash
# Fetches and writes what the sources need before anything is built: tables of Unicode, packages, js/ as Blood.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/intl/data.sh
blood pkg fetch
./scripts/js.sh
