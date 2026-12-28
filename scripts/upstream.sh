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

# COMMIT PARENT...: a commit of its files with our namespace in the place of theirs, `ps`. `val`, `len` and `push` belong
# to variables of that name.
renamed() {
    local from=$1 parents=()
    for parent; do parents+=(-p "$parent"); done
    rm -rf "$stage/tree" && mkdir "$stage/tree"
    git archive "$from" | tar xf - -C "$stage/tree"
    find "$stage/tree" -name '*.blood' -print0 | xargs -0 sed -i -E \
        's/^namespace ps\b/namespace bless/; s/(^|[^A-Za-z0-9_."\/-])ps\.(val|len|push)\b/\1PS.\2/g; s/(^|[^A-Za-z0-9_."\/-])ps\.([A-Za-z_])/\1bless.\2/g; s/\bPS\.(val|len|push)\b/ps.\1/g'
    GIT_INDEX_FILE="$stage/index" git --work-tree="$stage/tree" add -Af .
    git commit-tree "${parents[@]}" -m "PsychoScript with the namespace of Bless" "$(GIT_INDEX_FILE="$stage/index" git write-tree)"
    rm "$stage/index"
}
# What was merged last gets the name too, and is part of our history: then git compares like with like.
before=$(git merge-base HEAD "$commit")
if [[ $before == "$commit" ]]; then echo "nothing new"; exit; fi
base=$(renamed "$before")
git merge -q -s ours -m "The namespace of Bless in what was merged of PsychoScript" "$base"
git merge -X subtree=pkg/bless -m "Merge PsychoScript at $(git -C "$stage/ps" rev-parse --short "${1:-HEAD}")" "$(renamed "$commit" "$base")"
