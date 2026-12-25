#!/usr/bin/env bash
# Merges what is new in PsychoScript's Blood engine into pkg/bless: scripts/upstream.sh [COMMIT]
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git clone -q https://github.com/anomalyco/psychoscript.git "$stage/ps"
# The history of that directory alone. It comes out the same every time, so git knows what it has merged before.
commit=$(cd "$stage/ps" && git subtree split -q --prefix=blood/psychoscript "${1:-HEAD}")
git fetch -q "$stage/ps" "$commit"
git merge -X subtree=pkg/bless -m "Merge PsychoScript at $(git -C "$stage/ps" rev-parse --short "${1:-HEAD}")" "$commit"
