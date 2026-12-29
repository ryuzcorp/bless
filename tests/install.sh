#!/usr/bin/env bash
# Installs what `scripts/package.sh` made.
set -uo pipefail
cd "$(dirname "$0")/.." || exit
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failed=0
check() { # name got want
    if [[ $2 == "$3" ]]; then echo "ok    $1"; else echo "FAIL  $1"; echo "      got:  $2"; echo "      want: $3"; failed=1; fi
}
install() { # version [bindir]
    path=$PATH
    if [[ ${2-} ]]; then path="$2:$PATH"; fi
    PATH=$path BLESS_FILES=$work/files BLESS_VERSION=$1 BLESS_INSTALL_DIR=$work/bin sh scripts/install.sh 2>&1
}

version=$(bin/bless --version | tr -d v)
case $(uname -m) in
    x86_64) arch=amd64 ;;
    aarch64) arch=arm64 ;;
    *) echo "no release for $(uname -m)" >&2; exit 1 ;;
esac
mkdir "$work/files"
cp dist/bless-"$version"-linux-"$arch".tar.gz dist/bless-"$version"-linux-"$arch"-musl.tar.gz "$work/files/"
cat dist/SHA256SUMS-* >"$work/files/SHA256SUMS"
# An old glibc, musl, and nothing that says what the C library is.
mkdir "$work/old" "$work/musl" "$work/none"
printf '#!/bin/sh\necho "ldd (Debian GLIBC 2.28-10) 2.28"\n' >"$work/old/ldd"
printf '#!/bin/sh\necho "musl libc (x86_64)"\necho "Version 1.2.5"\n' >"$work/musl/ldd"
chmod +x "$work/old/ldd" "$work/musl/ldd"
# tar unpacks through gzip, which it needs beside it.
for tool in sh curl tar gzip sha256sum sed uname mktemp rm mkdir chmod cp mv grep tr; do ln -s "$(command -v "$tool")" "$work/none/"; done
install "v$version" >"$work/log"
check "installs the binary" "$("$work/bin/bless" --version)" "v$version"
check "and nothing else" "$(ls -A "$work/bin")" bless
check "on this glibc takes the glibc build" "$(grep -c "taking bless-$version-linux-$arch.tar.gz" "$work/log")" 1
for libc in old musl; do
    rm "$work/bin/bless"
    install "$version" "$work/$libc" >"$work/log-$libc"
    check "on $libc libc takes the static build" "$(grep -c "taking bless-$version-linux-$arch-musl.tar.gz" "$work/log-$libc")" 1
    check "which runs" "$("$work/bin/bless" --version)" "v$version"
done
rm "$work/bin/bless"
PATH=$work/none install "$version" >"$work/log-none"
check "with no ldd takes the static build" "$(grep -c "taking bless-$version-linux-$arch-musl.tar.gz" "$work/log-none")" 1
check "which runs" "$("$work/bin/bless" --version)" "v$version"
archives=$(for archive in "$work"/files/*.tar.gz; do tar tzf "$archive"; done | xargs)
check "the archives have the binaries and the licenses" "$archives" \
    "bless LICENSE THIRD-PARTY.txt bless LICENSE THIRD-PARTY.txt"
rm "$work/bin/bless"
sed -i 's/^./x/' "$work/files/SHA256SUMS"
check "refuses a wrong checksum" "$(install "$version" | tail -1 | grep -c 'checksum of .* is wrong')" 1
check "refuses a version that is a path" "$(install ../1 | grep -c 'is not a version')" 1
check "and installs nothing then" "$(ls -A "$work/bin")" ""
[[ $failed == 0 ]] || cat "$work/log"
exit $failed
