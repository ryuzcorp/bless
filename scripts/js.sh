#!/usr/bin/env bash
# Embeds js/ in the command, compiled: Blood has no way to include a file, so this writes pkg/command/js.blood.
set -euo pipefail
cd "$(dirname "$0")/.."

# In dependency order: a class must come after the one it extends.
runtime=(wasm web clone base encoding lib/web-streams-polyfill/library streams form keys subtle context intl language
    lib/urlpattern-polyfill/library global messages command/graph command/answers command/hooks command/shared command/stack command/load command/events command/start command/close)

out=pkg/command/js.blood
# Blood reads all of the packages to build one of them.
[[ -e $out ]] || printf 'namespace command\npriv const RUNTIME: str = ""\npriv fn compiled_module(_name: str) -> Option<str> { .None }\n' >"$out"
blood build embed.main -o bin/embed >/dev/null
new=$(mktemp)
trap 'rm -f "$new"' EXIT
bin/embed "${runtime[@]}" >"$new"
# An unchanged file keeps its place in the compiler's cache.
cmp -s "$new" "$out" || cp "$new" "$out"
