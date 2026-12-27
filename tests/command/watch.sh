#!/usr/bin/env bash
# `--watch`: a change of a file that the program loaded runs it again, and one of another file does not. The arguments are the
# command that runs FILE: `bin/bless --watch --watch-preserve-output`, or `nub watch`.
set -euo pipefail
work=$(mktemp -d)
trap 'kill $pid 2>/dev/null || true; wait 2>/dev/null || true; rm -rf "$work"' EXIT
[[ $1 == */* ]] && set -- "$(realpath "$1")" "${@:2}"
cd "$work"
mkdir lib
echo 'export const value = "one";' >lib/value.mjs
echo 'module.exports = "a";' >lib/common.cjs
echo '1' >lib/other.txt
cat >main.mjs <<'M'
import { value } from "./lib/value.mjs";
import common from "./lib/common.cjs";
console.log("ran", value, common, process.argv[2]);
if (value === "bad") process.exit(3);
if (value === "stays") setInterval(() => {}, 1000);
M
"$@" main.mjs told >out 2>&1 &
pid=$!
# has COUNT TEXT: waits until the text was printed so often.
has() {
    for _ in {1..100}; do
        if (($(grep -c -- "$2" out || true) >= $1)); then return 0; fi
        sleep 0.1
    done
    echo "no '$2' ($1 times) in:" >&2; cat out >&2; exit 1
}
has 1 "ran one a told"
has 1 "Completed running"
echo 'export const value = "stays";' >lib/value.mjs
has 1 "ran stays a told"
# The way of many editors: another file takes the place.
echo 'module.exports = "b";' >lib/new && mv lib/new lib/common.cjs
has 1 "ran stays b told"
echo 'export const value = "bad";' >lib/value.mjs
has 1 "ran bad b told"
has 1 "Failed running"
echo '2' >lib/other.txt
sleep 0.6
(($(grep -c ^ran out) == 4)) || { echo "a file that it did not load ran it again" >&2; cat out >&2; exit 1; }
kill $pid
# Nub leaves it to the signal.
wait $pid || [[ $? == 143 ]]
