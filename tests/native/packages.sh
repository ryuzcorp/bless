#!/usr/bin/env bash
# Native addons of the registry answer as on Node, and the program ends with the same code. Needs Node, Nub and the network.
set -euo pipefail
cd "$(dirname "$0")/../.."

root=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat >"$work/package.json" <<'EOF'
{
  "name": "native-packages",
  "private": true,
  "dependencies": {
    "@node-rs/xxhash": "1.7.8",
    "bcrypt": "6.0.0",
    "msgpackr-extract": "3.0.7",
    "@swc/core": "1.16.32"
  }
}
EOF
# Nub runs the scripts of packages only when somebody approved them.
(cd "$work" && nub install >/dev/null 2>&1 || true)
(cd "$work" && nub approve-builds --all >/dev/null 2>&1)
(cd "$work" && nub install >/dev/null 2>&1)

cat >"$work/xxhash.mjs" <<'EOF'
import { xxh64 } from '@node-rs/xxhash';
console.log('one-shot64', xxh64('hello world').toString(16));
EOF
cat >"$work/bcrypt.mjs" <<'EOF'
import bcrypt from 'bcrypt';
const hash = await bcrypt.hash('hello world', 4);
console.log('hash prefix', hash.slice(0, 7));
console.log('compare true', await bcrypt.compare('hello world', hash));
console.log('rounds', bcrypt.getRounds(hash));
EOF
cat >"$work/msgpackr.mjs" <<'EOF'
import pkg from 'msgpackr-extract';
const ab = new Uint8Array([0x81, 0xa1, 0x61, 0xa5, 0x68, 0x65, 0x6c, 0x6c, 0x6f]).buffer;
console.log('extracted', JSON.stringify(pkg.extractStrings(0, ab.byteLength, ab)));
EOF
cat >"$work/swc.mjs" <<'EOF'
import { transformSync } from '@swc/core';
const { code } = transformSync('const x: number = 1;', { jsc: { parser: { syntax: 'typescript' } } });
console.log('swc', JSON.stringify(code.trim()));
EOF

for probe in xxhash bcrypt msgpackr swc; do
  (cd "$work" && node "$probe.mjs" >node.out 2>&1; echo "$?" >node.code)
  (cd "$work" && "$root/bin/bless" "$probe.mjs" >bless.out 2>&1; echo "$?" >bless.code)
  if ! diff "$work/node.out" "$work/bless.out"; then echo "packages: $probe differs" >&2; exit 1; fi
  if [[ $(cat "$work/node.code") != "$(cat "$work/bless.code")" ]]; then echo "packages: $probe ends differently" >&2; exit 1; fi
  echo "packages: $probe answers as Node does"
done
