#!/usr/bin/env bash
# Runs the programs of this directory, one of them in a terminal, and compares what they print and their exit codes with what Node did.
# `--update` asks the `node` in the path again.
set -euo pipefail
cd "$(dirname "$0")/programs"

# Which functions ran, and who says so, is not the same.
ran() {
    local out status=0
    out=$("$@" 2>&1 </dev/null) || status=$?
    grep -vE '^    at |^ *\^+$|^(Node.js|Bless) v|^(file://)?/.*:[0-9]+$' <<<"$out" | grep -v '^$' || true
    echo "status $status"
}

[[ ${1-} == --update ]] && python3 ../terminal.py node ../terminal.cjs >../terminal.txt
[[ ${1-} == --update ]] && for program in *.* modules/*.cjs modules/*.mjs unmarked/*.js; do [[ $program == *.out ]] || NODE_NO_WARNINGS=1 ran node "$program" >"$program.out" ; done
failed=0
# Under this name it takes a file for CommonJS that does not say what it is.
as=$(mktemp -d)
trap 'rm -rf "$as"' EXIT
ln -s "$PWD/../../../bin/bless" "$as/node"
for expected in *.out */*.out; do
    program=${expected%.out}
    diff "$expected" <(ran "$as/node" "$program") || { echo "^ $program"; failed=1; }
done
# And under its own it does not.
diff <(echo 'module.js undefined') <(../../../bin/bless unmarked/module.js) || failed=1
[[ $(ran ../../../bin/bless unmarked/common.js) == *"module is not defined"* ]] || { echo "a file that says nothing is not a module"; failed=1; }
diff <(echo 'in 2') <(echo 'console.log("in", 1 + 1)' | ../../../bin/bless -) || failed=1
diff <(echo "[ 'a', 'b' ] undefined") <(../../../bin/bless -e 'console.log(process.argv.slice(1), typeof require)' a b) || failed=1
diff <(echo "[eval]") <(../../../bin/bless --input-type=commonjs -e 'console.log(__filename)') || failed=1
diff <(echo "function") <(../../../bin/bless -p 'typeof require') || failed=1
# Node ends its own process over this one.
diff <(echo 'still here true') <(../../../bin/bless own/gone.mjs) || failed=1
diff <(echo 'done') <(../../../bin/bless own/language.mjs 2>/dev/null) || failed=1
status=0; ../../../bin/bless -e 'await new Promise(() => {})' 2>/dev/null || status=$?
[[ $status == 13 ]] || { echo "an await that never ends: $status, not 13"; failed=1; }
diff ../terminal.txt <(python3 ../terminal.py ../../../bin/bless ../terminal.cjs) || { echo "^ terminal.cjs"; failed=1; }
# It adds what is missing to the files of Nub and npm, once, and leaves what is there. Only a static build asks for WebAssembly.
if grep -qa /ld-linux- ../../../bin/bless; then expected=../setup.txt; else expected=../setup-static.txt; fi
(
    mkdir -p "$as/own/.config/nub" "$as/new" "$as/was"
    printf '// {\n{\n  "nodeCompat": false,\n}\n' >"$as/own/.config/nub/nub.jsonc"
    printf 'registry=https://example.org/\nsupportedArchitectures={"os":["linux"]}\n' >"$as/own/.npmrc"
    printf 'registry=https://example.org/\nsupportedArchitectures={"cpu":["current","wasm32"]}\npackageExtensions={"rollup@4":{"dependencies":{"@rollup/wasm-node":"4"}},"rollup@5":{"dependencies":{"@rollup/wasm-node":"5"}},"lightningcss":{"dependencies":{"lightningcss-wasm":"1"}}}\n' >"$as/was/.npmrc"
    unset XDG_CONFIG_HOME
    cp ../../../bin/bless "$as/bless"
    export PATH="$as:$PATH"
    for home in new new own was; do status=0; HOME="$as/$home" bless --setup-nub || status=$?; echo "status $status"; done
    cat "$as"/new/.config/nub/nub.jsonc "$as"/own/.config/nub/nub.jsonc "$as"/was/.config/nub/nub.jsonc "$as"/own/.npmrc "$as"/was/.npmrc
) 2>&1 | sed "s|$as||" | diff "$expected" - || { echo "^ bless --setup-nub"; failed=1; }
../watch.sh ../../../bin/bless --watch --watch-preserve-output || failed=1
exit $failed
