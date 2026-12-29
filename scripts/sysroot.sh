#!/usr/bin/env bash
# sysroot.sh ARCH DIR: unpacks the C library and the compiler files that Debian 11
# (glibc 2.31) ships for ARCH (amd64, arm64) into DIR, for clang --sysroot. The packages
# come from snapshot.debian.org, pinned by date, and every one is checked against its
# SHA-256; nothing is kept but what is unpacked. Needs ar, curl, sha256sum and tar.
set -euo pipefail
arch=${1:?pass amd64 or arm64} out=${2:?pass where the sysroot goes}
snapshot=https://snapshot.debian.org
# libc6 and libc6-dev are the C library, linux-libc-dev its kernel headers, and of gcc 10
# what clang takes from it: crtbegin and friends, libgcc. One date each: the newest
# Debian 11 files are security updates, the compiler ones never changed after the release.
case $arch in
    amd64 | arm64) ;;
    *) echo "sysroot.sh: no Debian 11 files for $arch" >&2; exit 1 ;;
esac
files=(
    "archive/debian-archive/20261003T165950Z/debian-security/pool/updates/main/g/glibc/libc6_2.31-13+deb11u14_$arch.deb"
    "archive/debian-archive/20261003T165950Z/debian-security/pool/updates/main/g/glibc/libc6-dev_2.31-13+deb11u14_$arch.deb"
    "archive/debian-archive/20261003T165950Z/debian-security/pool/updates/main/l/linux/linux-libc-dev_5.10.262-1_$arch.deb"
    "archive/debian-archive/20250624T082030Z/debian/pool/main/g/gcc-10/libgcc-s1_10.2.1-6_$arch.deb"
    "archive/debian-archive/20250624T082030Z/debian/pool/main/g/gcc-10/libgcc-10-dev_10.2.1-6_$arch.deb"
)
case $arch in
    amd64) sums=(
        718e3ed8c92207caf5b541e7332affad4f62501cbab3f0cffbe9e6db0b89eae9
        7d4002192e09c3cc97f31dcc85ecd7741adbec9011abbdd14fb1790cab20bffa
        77e61a88d14b5dabfea170587fc2cb1020b950c6326d54915f54c4f16fb819e8
        e478f2709d8474165bb664de42e16950c391f30eaa55bc9b3573281d83a29daf
        3b711374092b84e732c4e73cf33e02cff02e34a5f105eb6467de8d9038e4cd9d
    ) ;;
    arm64) sums=(
        d73eeec775c9c13bdac6b7afcb075e011920a9ecac28dc169e4c405b0dd90cd5
        e7da98c4a0e13c1935a1410d56c5f4b9217864c715eeac9e79acf08fe993df3e
        5060053f18a14a9be3c4d27274ab81598809d7927083d9cd8ca738aeb110885e
        e2fcdb378d3c1ad1bcb64d4fb6b37aab44011152beca12a4944f435a2582df1f
        80fc73d339ada2e194175afe83cd89014565242153b6e3c2128849d8817da367
    ) ;;
esac

rm -rf "$out"
mkdir -p "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for i in "${!files[@]}"; do
    deb=$work/$(basename "${files[$i]}")
    # The file name has a +, which the address has escaped.
    curl -fsSL --proto '=https' -o "$deb" "$snapshot/${files[$i]//+/%2B}"
    echo "${sums[$i]}  $deb" | sha256sum -c - >/dev/null
    # ar, not dpkg-deb: the files land where the packages put them. The flag names
    # the compression, which tar does not take from a pipe by itself.
    member=$(ar t "$deb" | grep '^data\.tar')
    case $member in
        *.tar.xz) flag=J ;;
        *.tar.gz) flag=z ;;
        *.tar.zst) flag=--zstd ;;
        *) echo "sysroot.sh: cannot unpack $member" >&2; exit 1 ;;
    esac
    ar p "$deb" "$member" | tar -x"$flag" -C "$out"
done
# Debian links /lib64/ld-linux and the .so names of libc6-dev absolutely; inside
# a sysroot those have to be relative.
while IFS= read -r link; do
    target=$(readlink "$link")
    ln -sf "$(realpath --relative-to="$(dirname "$link")" "$out$target")" "$link"
done < <(find "$out" -lname '/*')
echo "$out"
