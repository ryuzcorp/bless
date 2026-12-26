#!/usr/bin/env bash
# release.sh [--target TRIPLE] [PACKAGE.main OUT]: builds bin/bless, or a program that embeds Bless, for use instead of for work on
# it. The program is optimized as a whole, and by counts of what a first build ran: the programs in tests/training, or what the
# command `$TRAIN BINARY` makes of it. Needs lld and llvm-profdata of clang's version, which has to be Blood's: 23.
set -euo pipefail
target=()
if [[ ${1:-} == --target ]]; then target=(--target "$2"); shift 2; fi
entry=${1:-command.main} out=${2:-bin/bless} bless=$(cd "$(dirname "$0")/.." && pwd)
# Without its linker Blood leaves out the optimization of the whole, and says nothing.
for tool in clang ld.lld llvm-profdata; do
    if ! "$tool" --version 2>/dev/null | grep -qE '(version|LLD) 23\.'; then echo "release.sh needs $tool 23" >&2; exit 1; fi
done
if [[ $PWD == "$bless" ]]; then
    [[ -e pkg/intl/data.blood ]] || ./scripts/intl/data.sh
    blood pkg fetch
    ./scripts/js.sh
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/counts"
blood build "$entry" --lto thin --pgo "generate=$work/counts" -o "$work/counting"
# A process that gets killed writes no counts.
export LLVM_PROFILE_FILE="$work/counts/%p.profraw"
if [[ -n ${TRAIN:-} ]]; then "$TRAIN" "$work/counting"; else
    for program in "$bless"/tests/training/*.mjs; do "$work/counting" "$program" >/dev/null; done
fi
unset LLVM_PROFILE_FILE
find "$work/counts" -name '*.profraw' -size +0 -exec llvm-profdata merge -o "$work/profile" {} +
# For another target than its own, clang may not find what it takes from GCC.
[[ ${#target[@]} -eq 0 ]] || export CCC_OVERRIDE_OPTIONS="# ^--gcc-install-dir=$(dirname "$(gcc -print-libgcc-file-name)")"
blood build "$entry" --lto thin --pgo "use=$work/profile" -o "$out" "${target[@]}"
