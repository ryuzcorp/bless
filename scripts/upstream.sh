#!/usr/bin/env bash
# Merges what is new in PsychoScript's Blood engine into pkg/bless: scripts/upstream.sh [COMMIT]
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git clone -q https://github.com/anomalyco/psychoscript.git "$stage/ps"
# The history of that directory alone. It comes out the same every time, so git knows what it has merged before.
commit=$(cd "$stage/ps" && git subtree split -q --prefix=blood/psychoscript "${1:-HEAD}")
# Its namespace is `ps`, ours has the name of the package. `val`, `len` and `push` belong to variables called `ps`.
git -C "$stage/ps" checkout -q "$commit"
find "$stage/ps" -name '*.blood' -print0 | xargs -0 sed -i -E 's/^namespace ps\b/namespace bless/; s/(^|[^A-Za-z0-9_."\/-])ps\.(val|len|push)\b/\1PS.\2/g; s/(^|[^A-Za-z0-9_."\/-])ps\.([A-Za-z_])/\1bless.\2/g; s/\bPS\.(val|len|push)\b/ps.\1/g'
git -C "$stage/ps" -c user.name=upstream -c user.email=upstream@invalid commit -qam "The namespace of Bless"
commit=$(git -C "$stage/ps" rev-parse HEAD)
git fetch -q "$stage/ps" "$commit"
git merge -X subtree=pkg/bless -m "Merge PsychoScript at $(git -C "$stage/ps" rev-parse --short "${1:-HEAD}")" "$commit"
