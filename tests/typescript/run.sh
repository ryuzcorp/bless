#!/usr/bin/env bash
# Two comparisons with TypeScript's own compiler: what programs print, and what becomes of the files of TypeScript's own
# tests. `--update` writes down which of these files differ now; most of them are no programs.
set -euo pipefail
cd "$(dirname "$0")"
bless=$PWD/../../bin/bless made=$(mktemp -d) failed=0 version=5.9.3
trap 'rm -rf "$made"' EXIT
cp -r programs "$made/"
"$bless" compile.mjs "$made/programs"
for name in {enums,namespaces,classes,syntax,decorators}.ts {elements,classic/classic}.tsx; do
    (cd "$made/programs" && "$bless" "${name%.*}.js") >"$made/tsc.txt"
    (cd programs && "$bless" "$name") 2>&1 | diff "$made/tsc.txt" - || { echo "$name differs" && failed=1; }
done

if [[ ! -d .suite/tests ]]; then
    git clone -q --depth 1 --filter=blob:none --sparse --branch "v$version" -c advice.detachedHead=false https://github.com/microsoft/TypeScript .suite
    git -C .suite sparse-checkout set tests/cases/conformance tests/cases/compiler
fi
node conformance.mjs .suite/tests/cases "$bless" >"$made/differ.txt"
if [[ ${1-} == --update ]]; then cp "$made/differ.txt" differ.txt; else diff differ.txt "$made/differ.txt" || failed=1; fi
exit $failed
