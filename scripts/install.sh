#!/bin/sh
# Installs bless from GitHub Releases:
#
#   curl -fsSL https://raw.githubusercontent.com/ryuzcorp/bless/main/scripts/install.sh | sh
#
#   --beta               the newest prerelease, not the newest stable release
#   BLESS_VERSION=0.1.0  this version
#   BLESS_INSTALL_DIR    where to: by default /usr/local/bin if it is writable, or ~/.local/bin
#
# SHA256SUMS shows that the download is whole, not who made it. For that:
#   gh attestation verify bless-VERSION-linux-ARCH.tar.gz --repo ryuzcorp/bless
#
# Everything is in functions, so a script that is cut off does nothing.
set -eu

releases=https://github.com/ryuzcorp/bless/releases

die() { echo "install: $*" >&2; exit 1; }
get() { curl -fsSL --proto '=https' --proto-redir '=https' "$@"; }

glibc_version() {
    # The version of glibc, or nothing when the C library is not glibc.
    ldd --version 2>/dev/null | sed -n '1s/^.* \([0-9][0-9]*\)\.\([0-9][0-9]*\)[^0-9]*$/\1.\2/p'
}

glibc_new_enough() {
    # True for glibc 2.31 or newer.
    # shellcheck disable=SC2046 # into major and minor
    set -- $(glibc_version | tr . ' ')
    [ $# -eq 2 ] && { [ "$1" -gt 2 ] || { [ "$1" -eq 2 ] && [ "$2" -ge 31 ]; }; }
}

newest() {
    # Redirects to the page of the release.
    page=$(get -o /dev/null -w '%{url_effective}' "$releases/latest") || die "there is no stable release yet; try --beta"
    echo "${page##*/}"
}
newest_beta() {
    get "https://api.github.com/repos/ryuzcorp/bless/releases?per_page=100" | tr -d ' \n' | tr '{' '\n' |
        sed -n 's/.*"tag_name":"\([^"]*\)".*"prerelease":true.*/\1/p' | head -n 1
}

main() {
    beta=
    for option; do
        case $option in
            --beta) beta=1 ;;
            *) die "unknown option: $option" ;;
        esac
    done
    [ "$(uname -s)" = Linux ] || die "bless runs on Linux only"
    case $(uname -m) in
        x86_64) arch=amd64 ;;
        aarch64 | arm64) arch=arm64 ;;
        *) die "there is no bless for $(uname -m)" ;;
    esac
    for tool in curl tar sha256sum; do command -v "$tool" >/dev/null || die "$tool is needed"; done

    if [ -n "${BLESS_VERSION:-}" ]; then tag=$BLESS_VERSION
    elif [ -n "$beta" ]; then tag=$(newest_beta)
    else tag=$(newest); fi
    version=${tag#v}
    # It becomes part of a URL and of a file name.
    case $version in
        '' | *[!0-9A-Za-z.-]*) die "'$version' is not a version" ;;
    esac

    # glibc 2.31 or newer runs the glibc build; anything else, the static one.
    name=bless-$version-linux-$arch-musl.tar.gz
    glibc=$(glibc_version)
    if glibc_new_enough; then
        name=bless-$version-linux-$arch.tar.gz
        echo "install: glibc $glibc, taking $name" >&2
    elif [ -n "$glibc" ]; then
        echo "install: glibc $glibc is older than 2.31, taking $name" >&2
    else
        echo "install: no glibc 2.31 or newer, taking $name" >&2
    fi
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    echo "install: downloading bless $version" >&2
    for file in "$name" SHA256SUMS; do
        if [ -n "${BLESS_FILES:-}" ]; then cp "$BLESS_FILES/$file" "$tmp/" # for tests
        else get -o "$tmp/$file" "$releases/download/v$version/$file"; fi || die "cannot get $file of $version"
    done
    (cd "$tmp" && grep "  $name\$" SHA256SUMS | sha256sum -c - >/dev/null 2>&1) || die "the checksum of $name is wrong"
    tar -xzf "$tmp/$name" -C "$tmp" bless

    dir=${BLESS_INSTALL_DIR:-}
    if [ -z "$dir" ]; then if [ -w /usr/local/bin ]; then dir=/usr/local/bin; else dir=$HOME/.local/bin; fi; fi
    mkdir -p "$dir"
    # A running bless keeps its file: a new one takes the name.
    chmod 755 "$tmp/bless"
    cp "$tmp/bless" "$dir/.bless.new"
    mv "$dir/.bless.new" "$dir/bless"
    echo "install: $("$dir/bless" --version) is in $dir" >&2

    case ":$PATH:" in *":$dir:"*) ;; *) echo "install: add $dir to PATH" >&2 ;; esac
}

main "$@"
