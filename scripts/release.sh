#!/usr/bin/env bash
# Builds a release binary from Blood's LLVM IR with ThinLTO and profile-guided optimization.
# Usage: scripts/release.sh [--target TRIPLE] [--symbols] [PACKAGE.main] [OUT]
#
# Environment:
#   TRAIN               Command run with the counting binary path as $1 instead of tests/training/*.mjs.
#                       Programs that end by a signal write no counts, so training programs must exit normally.
#   BLOOD_MUSL_SYSROOT  Sysroot directory for static *-linux-musl targets (usr/lib/<arch>-linux-musl/).
#
# Needs blood and clang, llvm-link, and llvm-profdata from the same LLVM version that reads Blood's IR (LLVM 23 for Blood 0.0.22).
set -euo pipefail

target=""
symbols=0
pos=()
while [[ $# -gt 0 ]]; do
    case $1 in
        --target)
            [[ $# -ge 2 ]] || { echo "release.sh: --target requires a triple" >&2; exit 1; }
            target=$2
            shift 2
            ;;
        --target=*)
            target=${1#--target=}
            shift
            ;;
        --symbols)
            symbols=1
            shift
            ;;
        -h|--help)
            sed -n '2,10s/^# \{0,1\}//p' "$0"
            exit 0
            ;;
        --)
            shift
            pos+=("$@")
            break
            ;;
        -*)
            echo "release.sh: unknown option: $1" >&2
            exit 1
            ;;
        *)
            pos+=("$1")
            shift
            ;;
    esac
done

[[ ${#pos[@]} -le 2 ]] || { echo "release.sh: usage: $0 [--target TRIPLE] [--symbols] [PACKAGE.main] [OUT]" >&2; exit 1; }
entry=${pos[0]:-command.main}
out=${pos[1]:-bin/bless}

# Check LLVM tools and verify they share one major version.
missing=()
for tool in clang llvm-link llvm-profdata; do
    command -v "$tool" >/dev/null 2>&1 || missing+=("$tool")
done
if [[ ${#missing[@]} -gt 0 ]]; then
    echo "release.sh: missing required tool(s): ${missing[*]}" >&2
    echo "release.sh: install clang, llvm-link and llvm-profdata from the same LLVM version that reads Blood's IR (LLVM 23 for Blood 0.0.22) and put them on PATH." >&2
    exit 1
fi

llvm_major() {
    "$1" --version 2>/dev/null | sed -n 's/.*version \([0-9][0-9]*\).*/\1/p;T;q'
}
v_clang=$(llvm_major clang)
v_link=$(llvm_major llvm-link)
v_prof=$(llvm_major llvm-profdata)
if [[ -z $v_clang || -z $v_link || -z $v_prof ]]; then
    echo "release.sh: could not determine LLVM version (clang=${v_clang:-?}, llvm-link=${v_link:-?}, llvm-profdata=${v_prof:-?})" >&2
    exit 1
fi
if [[ $v_clang != "$v_link" || $v_clang != "$v_prof" ]]; then
    echo "release.sh: LLVM version mismatch: clang=$v_clang, llvm-link=$v_link, llvm-profdata=$v_prof" >&2
    echo "release.sh: clang, llvm-link and llvm-profdata must all come from the same LLVM version." >&2
    exit 1
fi

bless_root=$(cd "$(dirname "$0")/.." && pwd)
if [[ $PWD == "$bless_root" ]]; then
    [[ -e pkg/intl/data.blood ]] || ./scripts/intl/data.sh
    blood pkg fetch
    ./scripts/js.sh
fi

work=$(mktemp -d "${TMPDIR:-/tmp}/bless-release.XXXXXX")
trap 'rm -rf "$work"' EXIT

blood_args=(--db "$work/db" build "$entry" --release --emit ir -o "$work/ir")
[[ -z $target ]] || blood_args+=(--target "$target")
blood "${blood_args[@]}"

read -r -a cflags <<<"$(sed -n 's/^cflags: //p' "$work/ir/MANIFEST.txt")"
mapfile -t files < <(sed -n 's/^\([0-9][0-9][0-9][0-9]-[^ ]*\.ll\) [0-9].*/\1/p' "$work/ir/MANIFEST.txt")
[[ ${#files[@]} -gt 0 ]] || { echo "release.sh: no IR files listed in MANIFEST.txt" >&2; exit 1; }

# Prefer ThinLTO (much faster build, slightly faster and smaller binary); fall back to one linked module.
use_thin=0
has_lld=0
lto_ld=()
if command -v ld.lld >/dev/null 2>&1; then
    lto_ld=(-fuse-ld=lld)
    has_lld=1
    use_thin=1
elif command -v ld.gold >/dev/null 2>&1 && [[ -e /usr/lib/LLVMgold.so || -e /usr/lib64/LLVMgold.so ]]; then
    lto_ld=(-fuse-ld=gold)
    use_thin=1
fi

train_cflags=("${cflags[@]}")
train_link=(-Wl,--gc-sections -lm)
final_link=(-Wl,--gc-sections -lm)
if [[ $target == *-linux-musl ]]; then
    arch=${target%%-*}
    sysroot=${BLOOD_MUSL_SYSROOT:-}
    if [[ -n $sysroot ]]; then
        musl_lib="$sysroot/usr/lib/${arch}-linux-musl"
        [[ -e $musl_lib/libc.a ]] || musl_lib="$sysroot"
    else
        musl_lib="/usr/lib/${arch}-linux-musl"
    fi
    if [[ ! -e $musl_lib/crt1.o || ! -e $musl_lib/libc.a ]]; then
        echo "release.sh: missing musl crt1.o or libc.a in $musl_lib (install musl-dev or set BLOOD_MUSL_SYSROOT)" >&2
        exit 1
    fi
    # Host libclang_rt.profile is usually built against glibc, so build the counting binary for the host.
    train_cflags=()
    for f in "${cflags[@]}"; do
        [[ $f == --target=* ]] || train_cflags+=("$f")
    done
    final_link=(
        -static "-B$musl_lib/" "-L$musl_lib" --gcc-toolchain=/usr "--target=$target"
        -Wl,--gc-sections -Wl,--build-id=none -Wl,-z,relro,-z,now
        -Wl,--push-state -Wl,--as-needed -lm -Wl,--pop-state
    )
    [[ -z $sysroot ]] || final_link+=("--sysroot=$sysroot")
    [[ $has_lld -eq 1 ]] && final_link+=(-Wl,-z,nopack-relative-relocs)
fi
[[ $symbols -eq 1 ]] || final_link+=(-Wl,-s)

jobs=$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)

if [[ $use_thin -eq 0 ]]; then
    ir_paths=()
    for name in "${files[@]}"; do ir_paths+=("$work/ir/$name"); done
    llvm-link -o "$work/all.bc" "${ir_paths[@]}"
fi

compile_and_link() {
    local mode=$1 dest=$2
    shift 2
    local extra=("$@")
    local use_cflags=("${cflags[@]}")
    local use_link=("${final_link[@]}")
    if [[ $mode == train ]]; then
        use_cflags=("${train_cflags[@]}")
        use_link=("${train_link[@]}")
    fi
    if [[ $use_thin -eq 1 ]]; then
        local objdir="$work/obj-$mode"
        rm -rf "$objdir" && mkdir -p "$objdir"
        printf '%s\n' "${files[@]}" | xargs -P "$jobs" -I{} \
            clang -c "${use_cflags[@]}" -flto=thin "${extra[@]}" "$work/ir/{}" -o "$objdir/{}.o"
        clang "${lto_ld[@]}" -flto=thin "${extra[@]}" "${use_link[@]}" -o "$dest" "$objdir"/*.o
    else
        local obj="$work/obj-$mode.o"
        clang -c "${use_cflags[@]}" "${extra[@]}" "$work/all.bc" -o "$obj"
        clang "${extra[@]}" "${use_link[@]}" -o "$dest" "$obj"
    fi
}

counting="$work/counting"
compile_and_link train "$counting" -fprofile-generate

profdir="$work/prof"
mkdir -p "$profdir"
if [[ -n ${TRAIN+set} ]]; then
    [[ -n $TRAIN ]] || { echo "release.sh: TRAIN is set but empty" >&2; exit 1; }
    LLVM_PROFILE_FILE="$profdir/train-%p-%m.profraw" bash -c "$TRAIN"' "$1"' _ "$counting"
else
    shopt -s nullglob
    scripts=("$bless_root"/tests/training/*.mjs)
    shopt -u nullglob
    [[ ${#scripts[@]} -gt 0 ]] || { echo "release.sh: no training programs in $bless_root/tests/training" >&2; exit 1; }
    pids=()
    i=0
    for s in "${scripts[@]}"; do
        LLVM_PROFILE_FILE="$profdir/$i.profraw" "$counting" "$s" >/dev/null &
        pids+=($!)
        i=$((i + 1))
    done
    for pid in "${pids[@]}"; do
        wait "$pid" || { echo "release.sh: training program failed (programs must exit normally)" >&2; exit 1; }
    done
fi

shopt -s nullglob
raws=("$profdir"/*.profraw)
shopt -u nullglob
[[ ${#raws[@]} -gt 0 ]] || { echo "release.sh: no profile counts written (programs killed by a signal write no counts)" >&2; exit 1; }
llvm-profdata merge -o "$profdir/all.profdata" "${raws[@]}"

mkdir -p "$(dirname "$out")"
compile_and_link final "$work/out" \
    "-fprofile-use=$profdir/all.profdata" \
    -Wno-profile-instr-unprofiled \
    -Wno-profile-instr-out-of-date \
    -Wno-backend-plugin
cp "$work/out" "$out.tmp.$$"
chmod +x "$out.tmp.$$"
mv "$out.tmp.$$" "$out"
echo "ok: built $out"
