#!/usr/bin/env bash
# Runs the programs of this directory, and compares what they print and their exit codes with what Node did.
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

[[ ${1-} == --update ]] && for program in *.* modules/*.cjs modules/*.mjs unmarked/*.js; do [[ $program == *.out ]] || NODE_NO_WARNINGS=1 ran node "$program" >"$program.out" ; done
failed=0
for expected in *.out */*.out; do
    program=${expected%.out}
    diff "$expected" <(ran ../../../bin/bless "$program") || { echo "^ $program"; failed=1; }
done
diff <(echo 'in 2') <(echo 'console.log("in", 1 + 1)' | ../../../bin/bless -) || failed=1
diff <(echo "[ 'a', 'b' ] [eval]") <(../../../bin/bless -e 'console.log(process.argv.slice(1), __filename)' a b) || failed=1
status=0; ../../../bin/bless --input-type=module -e 'await new Promise(() => {})' 2>/dev/null || status=$?
[[ $status == 13 ]] || { echo "an await that never ends: $status, not 13"; failed=1; }
exit $failed
