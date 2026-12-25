#!/usr/bin/env bash
# Writes js/lib: two of the web's interfaces are finished libraries. Each is pinned, and becomes a part of the runtime
# whose names are what it exports.
set -euo pipefail
cd "$(dirname "$0")/.."

# Package, version, file, its types, checksum.
libraries=(
    "web-streams-polyfill 4.5.1 dist/ponyfill.mjs types/ponyfill.d.mts a45995fc6f0af6e296dc8df1c77beaa4a60b05eafb2b5c197a3e6e53aeb386d8f31b56df13a7be38737186619bf54b177be81e5f8fe59ddc490e0b3bc1b60ef6"
    "urlpattern-polyfill 10.1.0 dist/urlpattern.js dist/types.d.ts 2068caa7fa3434bdc1b28d4fca661444227130f3407ff20b3a97a774ff5fe41e9ed6b4c981d8223af81fa13f15c4201d63e5a2b1bf6e84668925fdf267657d9f"
)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
for library in "${libraries[@]}"; do
    read -r name version file types sha512 <<<"$library"
    curl -fsSL "https://registry.npmjs.org/$name/-/$name-$version.tgz" -o "$stage/$name.tgz"
    echo "$sha512  $stage/$name.tgz" | sha512sum -c --quiet
    mkdir "$stage/$name"
    tar -xzf "$stage/$name.tgz" -C "$stage/$name" --strip-components=1
    exports=$(sed -nE '$s/.*\bexport ?\{([^}]*)\};?$/\1/p' "$stage/$name/$file" | sed -E 's/(\w+) as (\w+)/\2:\1/g')
    mkdir -p "js/lib/$name"
    {
        echo "const{$(sed -E 's/:\w+//g' <<<"$exports")}=(()=>{"
        sed -E -f scripts/web-streams.sed -e '$s/\bexport ?\{[^}]*\};?$//' "$stage/$name/$file"
        echo "return{$exports}})();"
    } >"js/lib/$name/library.js"
    cp "$stage/$name/LICENSE" "$stage/$name/$types" "js/lib/$name/"
done
