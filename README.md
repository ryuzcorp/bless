<p align="center"><img src="website/public/cover.jpg" alt="BLESS, Blood Lang ECMAScript Substrate: a star in a golden ring of blades and wings, from which a drop falls"></p>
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

**[Documentation](https://ryuzcorp.com/bless)**: [install](https://ryuzcorp.com/bless/install), [use it with
Nub](https://ryuzcorp.com/bless/nub), [what works](https://ryuzcorp.com/bless/compatibility), [in a browser or a
worker](https://ryuzcorp.com/bless/embedding)

## Install and run

```sh
mise use -g 'github:ryuzcorp/bless[prerelease=true]'     # one file that needs nothing else
bless app.ts
```

[Install](https://ryuzcorp.com/bless/install) has a script for those without mise. `./scripts/build.sh` makes `bin/bless` from here.

It runs JavaScript, TypeScript and JSX, with most modules of Node, and starts in about 4 ms. It compiles nothing to machine code, so
work that keeps the processor busy is many times slower than in Node. Hono, Express, Fastify, Koa, Socket.IO and Axios run as they are.

With [Nub](https://nubjs.com), which has the packages and scripts, name it in `nub.jsonc`:

```jsonc
{ "nodeExecutable": "$(which bless)" }
```

or for your shell: `export NODE_EXECUTABLE=$(which bless)`.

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

Needs Blood 0.0.22, clang, git and Node 24. `./scripts/check.sh` checks and lints, `./scripts/test.sh` runs the tests of the
packages. [Contributing](https://ryuzcorp.com/bless/contributing) has the other suites, release builds, and where things are. The
documentation is in `website/docs`.

## Where it comes from

The engine started as the Blood engine of [PsychoScript](https://github.com/anomalyco/psychoscript), which is made for
small programs that call tools. Bless has its history, and merges its fixes. Packages from npm need much that PsychoScript
leaves out on purpose, such as `Proxy`, private members and WebAssembly, and that is why this is a project of its own.

## License

[Apache-2.0](LICENSE). PsychoScript (`pkg/bless`) is under the [MIT license](pkg/bless/LICENSE), and so are
the files of [Node](https://github.com/nodejs/node) under `js/`, which say so. The helper functions for decorators are those of
[TypeScript](https://github.com/microsoft/TypeScript) (Apache-2.0). `pkg/regex` and `pkg/rsa` come from [Blood](pkg/regex/LICENSE).
[THIRD-PARTY.md](THIRD-PARTY.md) has the notices of the projects that parts of the library follow.
