#!/usr/bin/env bash
# Packs the binaries it is given, made by `release.sh`, into dist/ as a release has them:
# `bless-VERSION-linux-ARCH.tar.gz` for the one that needs glibc, `bless-VERSION-linux-ARCH-musl.tar.gz`
# for the static one. Checks the glibc one: nothing needed beyond glibc's own libraries, no symbol
# newer than GLIBC_2.31, and `napi_*` exported, as soon as `pkg/command/native.c` defines them. The
# license text of each names what is linked into it; the glibc one takes the C library's from
# $BLESS_SYSROOT, the static one musl's from $MUSL_COPYRIGHT or from musl-dev. Adds the checksums
# to dist/SHA256SUMS-ARCH.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $# != 0 ]] || { echo "package.sh: pass the binaries to pack" >&2; exit 1; }
version=$($1 --version | tr -d v)
case $(uname -m) in
    x86_64) arch=amd64 ;;
    aarch64) arch=arm64 ;;
    *) echo "no release for $(uname -m)" >&2; exit 1 ;;
esac

check_glibc() { # binary: it runs where glibc 2.31 runs, and addons find it.
    while read -r lib; do
        case $lib in
            libc.so.6 | libm.so.6 | libdl.so.2 | libpthread.so.0 | librt.so.1) ;;
            *) echo "package.sh: $1 needs $lib, which is not glibc's own" >&2; exit 1 ;;
        esac
    done < <(objdump -p "$1" | sed -n 's/^ *NEEDED *//p')
    newer=$(objdump -T "$1" | awk '$3 == "*UND*" {v = $5; gsub(/[()]/, "", v); if (v ~ /^[A-Z]+_[0-9]/) print v}' | sort -u | awk -F'[._]' '$1 != "GLIBC" || $2 > 2 || $3 > 31')
    if [[ -n $newer ]]; then echo "package.sh: $1 needs ${newer//$'\n'/, }, newer than GLIBC_2.31" >&2; exit 1; fi
    # No packed relative relocations: the loader before glibc 2.36 refuses the program for them.
    if objdump -p "$1" | grep -q 'GLIBC_ABI_DT_RELR'; then echo "package.sh: $1 packs relative relocations, which need glibc 2.36" >&2; exit 1; fi
    # Whatever defines napi_* has to export it, for addons to load.
    if [[ -e pkg/command/native.c ]] && ! nm -D --defined-only "$1" | grep -qE ' (napi_|node_api_)'; then
        echo "package.sh: $1 exports no napi_* symbols" >&2; exit 1
    fi
}

blood=$(dirname "$(realpath "$(command -v blood)")")
musl_copyright=${MUSL_COPYRIGHT:-/usr/share/doc/musl-dev/copyright}
[[ -f $musl_copyright ]] || { echo "package.sh: no musl copyright at $musl_copyright" >&2; exit 1; }
mkdir -p dist
for bin in "$@"; do
    stage=$(mktemp -d)
    cp "$bin" "$stage/bless"
    cp LICENSE "$stage/"
    if file "$bin" | grep -q 'statically linked'; then
        name=bless-$version-linux-$arch-musl.tar.gz
        for part in "PsychoScript:pkg/bless/LICENSE" "What the library follows:THIRD-PARTY.md" \
            "Blood:$blood/LICENSE" "Blood's own parts:$blood/THIRD-PARTY-NOTICES.md" \
            "Unicode data:$blood/UNICODE-LICENSE.txt" "musl:$musl_copyright"; do
            printf '==== %s\n\n' "${part%%:*}"
            cat "${part#*:}"
            echo
        done >"$stage/THIRD-PARTY.txt"
    else
        name=bless-$version-linux-$arch.tar.gz
        check_glibc "$bin"
        copyright=${BLESS_SYSROOT:?package.sh: pass the Debian 11 sysroot in BLESS_SYSROOT}/usr/share/doc/libc6/copyright
        {
            printf '==== %s\n\n' PsychoScript; cat pkg/bless/LICENSE; echo
            printf '==== %s\n\n' "What the library follows"; cat THIRD-PARTY.md; echo
            printf '==== %s\n\n' Blood; cat "$blood/LICENSE"; echo
            printf '==== %s\n\n' "Blood's own parts"; cat "$blood/THIRD-PARTY-NOTICES.md"; echo
            printf '==== %s\n\n' "Unicode data"; cat "$blood/UNICODE-LICENSE.txt"; echo
            printf '==== %s\n\n' "The C library it needs: glibc 2.31"
            echo "Linked against the glibc 2.31 of Debian 11 (its packages libc6 and libc6-dev, the kernel"
            echo "headers of linux-libc-dev, and the compiler files of gcc-10), whose copyright is:"
            echo
            cat "$copyright"
        } >"$stage/THIRD-PARTY.txt"
    fi
    tar -C "$stage" --owner=0 --group=0 --mode=u+rwX,go+rX,go-w -czf "dist/$name" bless LICENSE THIRD-PARTY.txt
    rm -rf "$stage"
    echo "dist/$name"
done
(cd dist && sha256sum bless-"$version"-linux-"$arch"*.tar.gz | sort -u >"SHA256SUMS-$arch")
