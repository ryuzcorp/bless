#!/usr/bin/env bash
# Node's own tests, for the modules that Bless has. Fetches them once. Runs those of passing.txt; `--update` tries all of
# them and writes the list again.
set -euo pipefail
cd "$(dirname "$0")/../.."

suite=$PWD/tests/node/.suite
if [[ ! -d $suite ]]; then
    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    git clone -q --depth 1 --filter=blob:none --sparse -b v22.23.4 -c advice.detachedHead=false https://github.com/nodejs/node "$work"
    git -C "$work" sparse-checkout set test/common test/fixtures test/parallel
    mkdir "$suite"
    mv "$work/test/"{common,fixtures,parallel} "$suite"
    # The package.json of this repository is not theirs.
    echo '{}' >"$suite/package.json"
fi

# What these are about is not there: modules, options of the command and tools that Bless leaves out, and Node's own insides.
# The last ends before it finds that `v8.serialize` is missing, or after.
others='cluster|code|compile|coverage|corepack|cppheap|debug|debugger|dgram|domain|eslint|find|freelist|gc|h2|h2leak|heap|heapdump|heapsnapshot|http2|inspector|internal|js|macos|node|npm|openssl|permission|primordials|quic|repl|runner|sea|setproctitle|shadow|snapshot|sqlite|strace|testcfg|trace|tracing|v8|vfs|vm-measure-memory|vm-module|wasi|watch|webstorage|windows|worker-cleanexit-with-js'
results=$(mktemp -d)
# Some tests start processes that outlive them, out of reach of their group. Only ours run from this directory.
trap 'pkill -KILL -f "^$results/node " || true' EXIT
# Its name decides whether a file may be CommonJS without saying so.
cp bin/bless "$results/node"
bless=$results/node
export bless results suite

# One that needs something of a machine that others change fails here, and so does one that skips itself.
one() {
    local name=$1 options status=0 own
    # What these ask for is not there, or there anyway.
    options=$(sed -n 's/^\/\/ Flags: //p' "$suite/parallel/$name" | tr ' ' '\n' | grep -vE 'expose[-_](internals|gc)' || true)
    # Short, for the sockets in it: their paths may have 107 bytes.
    own=$(mktemp -d "$results/XXX")
    # Not with `&`: that would make it deaf to SIGINT.
    # shellcheck disable=SC2086
    TERM=xterm NODE_SKIP_FLAG_CHECK=1 NODE_TEST_KNOWN_GLOBALS=0 NODE_TEST_DIR="$own" sh -c 'echo $$ >"$0"; exec "$@"' "$results/$name.pid" \
        timeout 30 "$bless" -r "$PWD/tests/node/preload.cjs" $options "$suite/parallel/$name" >"$results/$name.log" 2>&1 </dev/null || status=$?
    # One that fails does not get to end the processes that it started. `timeout` made a group of them all.
    kill -KILL -- "-$(<"$results/$name.pid")" 2>/dev/null || true
    if [[ $status == 0 ]] && ! grep -q '^1..0 # Skipped' "$results/$name.log"; then echo "$name"; fi
}
export -f one

list=tests/node/passing.txt
if [[ ${1-} == --update ]]; then
    find "$suite/parallel" -name "test-*.js" -printf '%f\n' | grep -vE "^test-($others)[-.]" | LC_ALL=C sort >"$results/all"
else
    cp "$list" "$results/all"
fi
xargs -P "$(nproc)" -I{} bash -c 'one {}' <"$results/all" | LC_ALL=C sort >"$results/passed"
if [[ ${1-} == --update ]]; then
    cp "$results/passed" "$list"
    echo "$(wc -l <"$list") of $(wc -l <"$results/all")"
    rm -rf "$results"
elif ! diff "$list" "$results/passed"; then
    for name in $(comm -23 "$list" "$results/passed"); do tail -n 40 "$results/$name.log"; done
    echo "the logs are in $results"
    exit 1
else
    echo "$(wc -l <"$list") tests of Node passed"
    rm -rf "$results"
fi
