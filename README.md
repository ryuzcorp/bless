# Veia

A JavaScript engine and runtime in pure [Blood](https://github.com/anomalyco/blood). No V8, no JavaScriptCore, no JIT, and
no foreign code. *Veia* is Portuguese for vein.

It has two halves:

- **The engine** (`pkg/veia`): parser, compiler, bytecode VM, garbage collector and WebAssembly. A running program can be
  saved to bytes, and go on from them in another process.
- **The runtime** (`js/`): the web's interfaces, `Intl` and the `node:` modules, in TypeScript on top of a few functions in
  Blood.

**Early.** There is no command to run a file with yet: Veia is embedded.
[BLADE](https://github.com/ryuzcorp/blade), a runtime for Durable Objects, runs on it.

## Where it goes

A small `node`: `veia app.js`, with files, sockets, processes and Node's module loader, close enough that
[Nub](https://nubjs.com) can drive it like the real one. Nub has the TypeScript, the scripts and the packages. So Veia has
no package manager, bundler or test runner, and no interfaces of its own that a program could come to depend on.

Native addons (`.node`) need foreign code, so Veia will not load them. Those that also come as WebAssembly can run in its
interpreter.

## Conformance

| | |
|---|---|
| [test262](https://github.com/tc39/test262), the language | 32,690 of 37,973 pass; `tests/test262/failing.txt` lists the rest |
| [WebAssembly 2.0](https://github.com/WebAssembly/spec) | all of the core tests, with SIMD |

About 16,000 files of test262 are not run: code outside strict mode, modules, `Temporal`, shared memory and a few
proposals. `tests/test262/run.mjs` says which.

## Working on it

Needs Blood 0.0.22, clang, git and Node 24.

```sh
./scripts/check.sh          # check, lint and test every package
npm ci && npm run check     # types of js/
./tests/wasm/run.sh         # WebAssembly's own tests
./tests/test262/run.sh      # the language's; --update rewrites the list of what fails
```

| Path | |
|---|---|
| `pkg/veia` | The engine. No capabilities: a program reaches only the host functions it is given |
| `pkg/regex` | Regular expressions, from Blood |
| `pkg/wasm` | WebAssembly: reads, checks and runs modules |
| `pkg/intl` | What `Intl` knows, in packed tables, with sort keys and text segmentation |
| `pkg/crypto`, `pkg/rsa` | The arithmetic of `crypto.subtle` |
| `pkg/compress` | gzip and deflate in pieces |
| `js/` | The runtime. `node/` has the `node:` modules, `intl/` the classes of `Intl`, `lib/` two finished libraries, and `host.d.ts` the functions that whoever embeds Veia provides |
| `scripts/upstream.sh` | Merges what is new in PsychoScript |

## Where it comes from

The engine started as the Blood engine of [PsychoScript](https://github.com/anomalyco/psychoscript), which is made for
small programs that call tools. Veia has its history, and merges its fixes. Packages from npm need much that PsychoScript
leaves out on purpose, such as `Proxy`, private members and WebAssembly, and that is why this is a project of its own.

## License

[Apache-2.0](LICENSE). PsychoScript (`pkg/veia`) is under the [MIT license](pkg/veia/LICENSE), and so are the two libraries in
`js/lib`. `pkg/regex` and `pkg/rsa` come from [Blood](pkg/regex/LICENSE).
