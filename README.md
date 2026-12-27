<p align="center"><img src="docs/cover.jpg" alt="BLESS, Blood Lang ECMAScript Substrate: a star in a golden ring of blades and wings, from which a drop falls"></p>
<h1 align="center">BLESS</h1>
<p align="center"><b>B</b>lood <b>L</b>ang <b>E</b>CMA<b>S</b>cript <b>S</b>ubstrate</p>

A minimal JavaScript runtime for Durable Objects, in pure [Blood](https://github.com/anomalyco/blood), that also runs scripts as
a small `node` for [Nub](https://nubjs.com). No V8, no JavaScriptCore, no JIT, and no foreign code.

It has two halves:

- **The engine** (`pkg/bless`): parser, compiler, bytecode VM, garbage collector and WebAssembly. A running program can be
  saved to bytes, and go on from them in another process.
- **The runtime**: the web's interfaces, `Intl` and the `node:` modules. What is work rather than JavaScript is in Blood
  (`pkg/bless/src/lib`), the rest in TypeScript (`js/`).

**Early.** [BLADE](https://github.com/ryuzcorp/blade), a runtime for Durable Objects, runs on it.

## Running a program

```sh
./scripts/build.sh      # bin/bless, one file that needs nothing else
bin/bless app.js
```

`./scripts/release.sh` takes a minute and makes one that needs an eighth less time again: it optimizes the program as a whole,
with counts of what the programs in `tests/training` run. It needs clang, lld and llvm 23. A program that embeds Bless is built the
same way: `TRAIN=./train.sh scripts/release.sh [--target TRIPLE] PACKAGE.main OUT`, where `./train.sh BINARY` puts it to work.

A program is made of ES modules, and needs no `"type": "module"` to say so. CommonJS is for the packages in `node_modules`,
for files that end with `.cjs`, and for a package.json that asks for it. There are Node's timers, streams, events, files,
sockets, TLS, DNS, HTTP servers and clients, `fetch`, child processes, exit codes and messages. Hono, Express, Fastify, Koa,
Socket.IO and Axios run as they are. It starts in about 4 ms.

TLS is version 1.3 only and always checks certificates. A worker thread is a process of its own, so messages go between
them, and no shared memory. It compiles nothing to machine code, so work that keeps the processor busy is many times slower
than in Node.

It runs TypeScript and JSX as they are, enums and namespaces too, and checks no types. Of the nearest tsconfig.json it
follows `jsx` and what belongs to it, `experimentalDecorators`, `emitDecoratorMetadata` and `verbatimModuleSyntax`. The
newer decorators, which are to become part of JavaScript, do not work yet.

## With Nub

Name it as the Node of a project in its `nub.jsonc`, or of all of them in `~/.config/nub/nub.jsonc`:

```jsonc
{ "nodeExecutable": "/path/to/bless" }
```

Files, scripts, `nub watch`, and what they start as `node` run on Bless then. To a program it is Node 22, whose rules for
CommonJS it follows under that name. Tools with native addons, such as Vite, need Node: `NODE_EXECUTABLE=$(which node) nub run build`.

## Where it goes

Two uses decide what belongs here:

- **Durable Objects.** Thousands of small programs in one process, each with its own memory, limits on memory and time, and the
  ability to be saved and to go on later. So what counts is what one costs that waits, how fast it starts, and that none
  reaches another.
- **Nub.** Close enough to `node` that Nub can drive it, for scripts, workers and TypeScript. Nub has the scripts and the packages.

What neither needs stays out: a package manager, bundler or test runner, HTTP/2, UDP sockets, `node:vm`, `node:test`, ciphers and
keys of `node:crypto`, and interfaces of its own that a program could come to depend on. Native addons (`.node`) need foreign
code; those that also come as WebAssembly can run in its interpreter.

## In a browser, a worker or another engine

`./scripts/wasm.sh` builds Bless as one WebAssembly file (2.9 MB compressed). A program in it reaches only what it is given:

```js
import { Bless } from './js/guest/bless.mjs';

const bless = await Bless.open(await (await fetch('bless.wasm')).arrayBuffer(), {
    functions: { greeting: async (name) => `Hello, ${name}` },
});
await bless.run('export default await greeting("you")'); // 'Hello, you'
```

It takes about twice as long for a program as `bin/bless` does.

## Conformance

| | |
|---|---|
| [test262](https://github.com/tc39/test262), the language | 38,797 of 42,011 pass; `tests/test262/failing.txt` lists the rest |
| [Node 22's own tests](https://github.com/nodejs/node/tree/v22.23.4/test/parallel), without those of modules that Bless leaves out | 1,415 of 2,683 pass; `tests/node/passing.txt` lists them |
| [TypeScript's own tests](https://github.com/microsoft/TypeScript/tree/v5.9.3/tests/cases), for its compiler | 11,856 of 12,068 files become what TypeScript makes of them; most of the others are no valid programs |
| [WebAssembly 2.0](https://github.com/WebAssembly/spec) | all of the core tests, with SIMD |

About 12,000 files of test262 are not run: `Temporal`, shared memory and a few
proposals. `tests/test262/run.mjs` says which.

## Working on it

Needs Blood 0.0.22, clang, git and Node 24.

```sh
./scripts/check.sh          # check and lint every package
./scripts/test.sh           # their own tests
npm ci && npm run check     # types of js/
./tests/command/run.sh      # programs, against what Node prints for them
./tests/node/run.sh         # Node's own tests; --update rewrites the list of what passes
./tests/nub/run.sh          # Nub, with Bless in the place of Node
./tests/typescript/run.sh   # programs and TypeScript's own tests, against its compiler; --update rewrites the list of what differs
./scripts/wasm.sh           # bin/bless.wasm; needs wasm-ld, which is part of lld
./tests/guest/run.sh        # programs in that, in Node and in Bless itself
./tests/wasm/run.sh         # WebAssembly's
./tests/test262/run.sh      # the language's; --update rewrites the list of what fails
```

| Path | |
|---|---|
| `pkg/bless` | The engine, and in `src/lib` the library: the web's APIs, the `node:` modules and `Intl`. No capabilities: a program reaches only the host functions it is given |
| `pkg/regex` | Regular expressions, from Blood |
| `pkg/wasm` | WebAssembly: reads, checks and runs modules |
| `pkg/intl` | What `Intl` knows, in packed tables, with sort keys and text segmentation |
| `pkg/crypto`, `pkg/rsa`, `pkg/p521` | The arithmetic of `crypto.subtle` |
| `pkg/compress` | gzip, deflate and Brotli in pieces |
| `pkg/codecs` | The search for matches that they share, and Zstandard |
| `pkg/brotli` | Blood's decoder of Brotli, and streams on its tables |
| `pkg/command`, `pkg/embed` | `bless`: files, timers, sockets, TLS and the loop. `embed` puts `js/` into it, compiled |
| `pkg/guest` | The same engine as a WebAssembly library, without files, modules of Node and `Intl` |
| `js/` | The names of `pkg/bless/src/lib` as modules, with their types. `guest/` belongs to the WebAssembly library, and `host.d.ts` has the functions that whoever embeds Bless provides |
| `scripts/upstream.sh` | Merges what is new in PsychoScript |

## Where it comes from

The engine started as the Blood engine of [PsychoScript](https://github.com/anomalyco/psychoscript), which is made for
small programs that call tools. Bless has its history, and merges its fixes. Packages from npm need much that PsychoScript
leaves out on purpose, such as `Proxy`, private members and WebAssembly, and that is why this is a project of its own.

## License

[Apache-2.0](LICENSE). PsychoScript (`pkg/bless`) is under the [MIT license](pkg/bless/LICENSE), and so are
the files of [Node](https://github.com/nodejs/node) under `js/`, which say so. The helper functions for decorators are those of
[TypeScript](https://github.com/microsoft/TypeScript) (Apache-2.0). `pkg/regex` and `pkg/rsa` come from [Blood](pkg/regex/LICENSE).
[THIRD-PARTY.md](THIRD-PARTY.md) has the notices of the projects that parts of the library follow.
