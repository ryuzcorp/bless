#!/usr/bin/env bash
# Embeds js/ in what runs it, compiled: Blood has no way to include a file, so this writes pkg/{command,guest}/js.blood.
set -euo pipefail
cd "$(dirname "$0")/.."

# In dependency order: a class must come after the one it extends.
shared=(wasm web clone base encoding lib/web-streams-polyfill/library streams form keys subtle context language
    lib/urlpattern-polyfill/library global messages names)
command=(intl command/graph command/answers command/hooks command/shared command/stack command/load command/events command/start command/close)
guest=(command/graph guest/start)

# Blood reads all of the packages to build one of them.
[[ -e pkg/command/js.blood ]] || printf 'namespace command\npriv const RUNTIME: str = ""\npriv fn compiled_module(_name: str) -> Option<str> { .None }\n' >pkg/command/js.blood
[[ -e pkg/guest/js.blood ]] || printf 'namespace guest\npriv const RUNTIME: str = ""\n' >pkg/guest/js.blood
blood build embed.main -o bin/embed >/dev/null
new=$(mktemp)
trap 'rm -f "$new"' EXIT
write() {
    bin/embed "$@" >"$new"
    # An unchanged file keeps its place in the compiler's cache.
    cmp -s "$new" "pkg/$1/js.blood" || cp "$new" "pkg/$1/js.blood"
}
write command "${shared[@]}" "${command[@]}"
write guest "${shared[@]}" "${guest[@]}"
