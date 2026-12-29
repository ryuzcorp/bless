#!/usr/bin/env bash
# Native addons: the numbers of Blood are those of C, and what other threads bring is clean.
# Needs clang. Runs the C of threads.c under sanitizers, with glibc statically out of reach of none of it.
set -euo pipefail
cd "$(dirname "$0")/../.."

# The numbers in pkg/bless/src/lib/napi_numbers.blood are the places in FUNCTIONS in pkg/command/native.c.
mapfile -t c < <(sed -n '/^#define FUNCTIONS(X)/,/^$/p' pkg/command/native.c | grep -o 'X([a-z_0-9]*)' | sed 's/^X(//;s/)$//')
mapfile -t blood < <(sed -n 's/^    "\([a-z_0-9]*\)",$/\1/p' pkg/bless/src/lib/napi_numbers.blood)
if [[ ${#c[@]} != "${#blood[@]}" ]]; then echo "native: ${#c[@]} functions in C, ${#blood[@]} in Blood" >&2; exit 1; fi
for i in "${!c[@]}"; do
    if [[ ${c[$i]} != "${blood[$i]}" ]]; then echo "native: ${c[$i]} is ${blood[$i]} in Blood" >&2; exit 1; fi
done
echo "native: ${#c[@]} functions in the order of C"

# The helpers take the place of a function below 4096, in the order of the enum at `helper`.
mapfile -t h < <(sed -n 's/^enum { OPEN = 1, \(.*\) };$/OPEN,\1/p' pkg/command/native.c | tr ',' '\n' | sed 's/^ //;s/ =.*//')
n=1
for one in "${h[@]}"; do
    want="priv const NAPI_HELP_${one}: u64 = ${n}"
    if ! grep -qF "$want" pkg/bless/src/lib/napi.blood; then echo "native: ${want} is not in napi.blood" >&2; exit 1; fi
    n=$((n + 1))
done
echo "native: ${#h[@]} helpers in the order of C"

# What other threads bring, under every sanitizer. The depth test nests 20000 answers deep on this stack.
ulimit -s unlimited
clang=$(command -v clang-23 || command -v clang)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
"$clang" -g -O1 -fsanitize=address,undefined -fno-sanitize-recover=all -o "$work/threads_asan" tests/native/threads.c pkg/command/native.c -pthread -ldl
"$work/threads_asan"
"$clang" -g -O1 -fsanitize=thread -o "$work/threads_tsan" tests/native/threads.c pkg/command/native.c -pthread -ldl
"$work/threads_tsan"
echo "native: threads are clean under ASan, UBSan and TSan"

# What an addon of references, wraps, tags, externals, promises, scripts, work and queues does:
# Bless answers as Node does, and ends with the same code.
root=$PWD
node=$(command -v node)
"$clang" -shared -fPIC -o "$work/lifecycle.node" tests/native/lifecycle.c
cp tests/native/lifecycle.mjs "$work/lifecycle.mjs"
(cd "$work" && "$node" lifecycle.mjs > node.out 2>&1; echo "$?" > node.code)
(cd "$work" && "$root/bin/bless" lifecycle.mjs > bless.out 2>&1; echo "$?" > bless.code)
if ! diff "$work/node.out" "$work/bless.out"; then echo "native: lifecycle differs" >&2; exit 1; fi
if [[ $(cat "$work/node.code") != "$(cat "$work/bless.code")" ]]; then echo "native: lifecycle ends differently" >&2; exit 1; fi
echo "native: lifecycle answers as Node does"
