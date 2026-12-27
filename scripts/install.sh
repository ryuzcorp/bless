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

    name=bless-$version-linux-$arch.tar.gz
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
