#!/usr/bin/env bash
# Node's own suites for native addons, js-native-api and node-api. They have to pass as listed in passing.txt;
# `--update` runs all of them and writes the list anew. Needs clang, curl and Node, which our own test.cjs passes on first.
#
# Not built: addons that use the event loop of libuv, which Bless does not have. Not on the list, and why:
# - test_make_callback, test_make_callback_recurse: need vm contexts and domains
# - test_buffer, test_exception, test_worker_*finalization, test_instance_data and others need external buffers, which Bless
#   refuses as Node-API allows
set -euo pipefail
cd "$(dirname "$0")/../.."

version=22.23.4
suite=$PWD/tests/native/.suite
tree=$suite/node/test
clang=$(command -v clang-23 || command -v clang)
export suite tree clang

if [[ ! -d $suite/node ]]; then
    mkdir -p "$suite"
    # The package.json of this repository is not theirs.
    echo '{}' >"$suite/package.json"
    git clone -q --depth 1 --filter=blob:none --sparse -b "v$version" -c advice.detachedHead=false https://github.com/nodejs/node "$suite/node"
    git -C "$suite/node" sparse-checkout set test/js-native-api test/node-api test/common
fi
if [[ ! -d $suite/headers ]]; then
    mkdir -p "$suite/headers"
    curl -sSfL --retry 5 --retry-all-errors "https://nodejs.org/dist/v$version/node-v$version-headers.tar.gz" | tar xz -C "$suite/headers" --strip-components=2
fi

# Builds one target of a binding.gyp: the directory, the name, the definitions and the sources.
build() {
    local dir=$1 name=$2 defines=$3 sources=$4
    cd "$dir"
    # shellcheck disable=SC2086
    if grep -qs 'uv_loop_t\|uv_work_t' $sources; then return; fi
    local out=build/Release/$name.node
    mkdir -p build/Release
    # shellcheck disable=SC2086
    "$clang" -shared -fPIC -O1 -w -DBUILDING_NODE_EXTENSION -DNODE_GYP_MODULE_NAME="$name" $defines -I "$suite/headers/node" $sources -o "$out" "$suite/uv.o" -lstdc++
}
export -f build
"$clang" -c -fPIC -O1 -I "$suite/headers/node" tests/native/uv.c -o "$suite/uv.o"
node -e '
    const { dirname, join } = require("node:path"), { globSync, readFileSync } = require("node:fs");
    for (const file of globSync(join(process.env.tree, "*-api/*/binding.gyp"))) {
        const { targets } = eval(`(${readFileSync(file, "utf8").replace(/#.*$/gm, "")})`);
        for (const { target_name, sources, defines = [] } of targets)
            process.stdout.write([dirname(file), target_name, defines.map((d) => `-D${d}`).join(" "), sources.filter((s) => !s.endsWith(".h")).join(" ")].join("\0") + "\0");
    }' | xargs -0 -n4 -P "$(nproc)" bash -c 'build "$@"' _

# Our own test, which says what Node does.
mkdir -p tests/native/build/Release
"$clang" -shared -fPIC -O1 -DNAPI_EXPERIMENTAL -DNODE_GYP_MODULE_NAME=test_data -I "$suite/headers/node" tests/native/test_data.c -o tests/native/build/Release/test_data.node

# Under the name `node` Bless has the rules of Node for what is CommonJS.
results=$(mktemp -d)
cp bin/bless "$results/node"
export results
node tests/native/test.cjs
timeout 60 "$results/node" --expose-gc tests/native/test.cjs

one() {
    local log
    log=$results/$(tr / _ <<<"$1").log
    if TEST_SERIAL_ID=$$ timeout -k 5 60 "$results/node" --expose-gc "$tree/$1" >"$log" 2>&1; then echo "$1"; fi
}
export -f one
list=tests/native/passing.txt
if [[ ${1-} == --update ]]; then (cd "$tree" && printf '%s\n' *-api/*/test*.js) | grep -v testcfg >"$results/all"; else cp "$list" "$results/all"; fi
xargs -P "$(nproc)" -I{} bash -c 'one {}' <"$results/all" | LC_ALL=C sort >"$results/passed"
if [[ ${1-} == --update ]]; then
    cp "$results/passed" "$list"
    LC_ALL=C sort "$results/all" | comm -23 - "$list"
    echo "$(wc -l <"$list") of $(wc -l <"$results/all"); the logs are in $results"
elif ! diff "$list" "$results/passed"; then
    echo "the logs are in $results" >&2
    exit 1
else
    echo "native: $(wc -l <"$list") files of Node's suites pass"
    rm -rf "$results"
fi
