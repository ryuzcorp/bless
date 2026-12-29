---
title: Contributing
description: Building, checking and testing Bless, and where things are.
group: Project
order: 5
---

Needs Blood 0.0.25, clang, git, Node 24 and [Nub](https://nubjs.com).

```sh
./scripts/check.sh          # check and lint every package
./scripts/test.sh           # their own tests
nub ci && nub run check     # types of js/
./tests/command/run.sh      # programs, against what Node prints for them
bin/bless tests/shapes/run.mjs  # random programs of what the compiler fuses, against Node
./tests/node/run.sh         # Node's own tests; --update rewrites the list of what passes
./tests/nub/run.sh          # Nub, with Bless in the place of Node
./tests/typescript/run.sh   # programs and TypeScript's own tests, against its compiler; --update rewrites the list of what differs
./tests/native/run.sh       # native addons: the C under sanitizers
./tests/native/node.sh      # Node's own tests of Node-API; --update rewrites the list of what passes
./tests/native/packages.sh  # native addons of the registry, against Node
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

## Release builds

`./scripts/release.sh` takes a minute and makes one that needs an eighth less time again: it optimizes the program as a whole,
with counts of what the programs in `tests/training` run. It needs clang, lld and llvm 23. A program that embeds Bless is built the
same way: `TRAIN=./train.sh scripts/release.sh [--target TRIPLE] PACKAGE.main OUT`, where `./train.sh BINARY` puts it to work.

To release, set `PRG_VERSION` in `pkg/bless/src/lib/program.blood`, land it on `main` and push the tag `vVERSION`.

## Where it comes from

The engine started as the Blood engine of [PsychoScript](https://github.com/anomalyco/psychoscript), which is made for
small programs that call tools. Bless has its history, and merges its fixes. Packages from npm need much that PsychoScript
leaves out on purpose, such as `Proxy`, private members and WebAssembly, and that is why this is a project of its own.

## The documentation

It is this folder, the README and the comments in the sources, made with [blud](https://blud.bloodpkgs.org) and deployed from `main`.
The changelog is made of the releases. After `./scripts/prepare.sh`:

```sh
blud build        # makes site/, open site/index.html
```
