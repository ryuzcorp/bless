#!/usr/bin/env bash
# release.sh [--target TRIPLE] [--sysroot DIR] [--profile FILE] [PACKAGE.main OUT]: builds bin/bless, or a program that embeds
# Bless, for use instead of for work on it. The program is optimized as a whole, and by counts of what a first build ran: the
# programs in tests/training, or what the command `$TRAIN BINARY` makes of it. --sysroot builds against the C library there,
# for an older system. --profile keeps the merged counts in FILE: an existing one is used as is, so a second build for another
# target skips the counting. Needs lld and llvm-profdata of clang's version, which has to be Blood's: 23.
set -euo pipefail
target=()
if [[ ${1:-} == --target ]]; then target=(--target "$2"); shift 2; fi
if [[ ${1:-} == --sysroot ]]; then export BLESS_SYSROOT="$2"; shift 2; fi
profile=
if [[ ${1:-} == --profile ]]; then profile="$2"; shift 2; fi
entry=${1:-command.main} out=${2:-bin/bless} bless=$(cd "$(dirname "$0")/.." && pwd)
# Without its linker Blood leaves out the optimization of the whole, and says nothing.
for tool in clang ld.lld llvm-profdata; do
    if ! "$tool" --version 2>/dev/null | grep -qE '(version|LLD) 23\.'; then echo "release.sh needs $tool 23" >&2; exit 1; fi
done
[[ $PWD != "$bless" ]] || ./scripts/prepare.sh

export BLOOD_CC=$bless/scripts/cc/clang-bless
if [[ -z $profile || ! -f $profile ]]; then
    [[ -z $profile ]] || mkdir -p "$(dirname "$profile")"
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
    [[ -n $profile ]] || profile=$work/profile
    find "$work/counts" -name '*.profraw' -size +0 -exec llvm-profdata merge -o "$profile" {} +
fi
blood build "$entry" --lto thin --pgo "use=$profile" -o "$out" "${target[@]}"
