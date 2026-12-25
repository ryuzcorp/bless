#!/usr/bin/env bash
# Writes pkg/intl/data.blood from js/intl/data.txt: Blood has no way to include a file.
set -euo pipefail
cd "$(dirname "$0")/../.."

out=pkg/intl/data.blood
new=$(mktemp)
trap 'rm -f "$new"' EXIT
{
    echo '/// Written by scripts/intl/data.sh from js/intl/data.txt. Do not edit.'
    echo 'namespace intl'
    echo
    echo '/// Which data this is: a program that has used it starts anew with another.'
    echo "pub const DATA_PIN: str = \"$(sha256sum <js/intl/data.txt | cut -c1-16)\""
    printf 'priv const DATA: str = "'
    awk 'NR > 1 { printf "\\n" } { sub("\t", "\\t"); printf "%s", $0 }' js/intl/data.txt
    echo '"'
} >"$new"
# An unchanged file keeps its time stamp and its place in the compiler's cache.
cmp -s "$new" "$out" || cp "$new" "$out"
