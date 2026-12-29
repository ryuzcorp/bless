---
title: Compatibility
description: Modules, frameworks and test suites.
group: Reference
order: 3
---

There are Node's timers, streams, events, files, sockets, TLS, DNS, HTTP servers and clients, `fetch`, child processes, exit
codes and messages. Hono, Express, Fastify, Koa, Socket.IO and Axios run as they are. So do source maps, V8 value
serialization, file globbing, header validation, UUIDs, URL patterns, and the `navigator`, `Performance`, `Crypto`
and `WebSocket` globals.

- **TypeScript and JSX** run as they are, enums and namespaces too. Types are not checked. Of the nearest `tsconfig.json` it
  follows `jsx` and what belongs to it, `experimentalDecorators`, `emitDecoratorMetadata` and `verbatimModuleSyntax`.
- **TLS** is version 1.3 only and always checks certificates.
- **A worker thread** is a process of its own, until the program makes a `SharedArrayBuffer` or a shared
  `WebAssembly.Memory`: workers after that are threads that have it too, and take turns.
- **`eval(...)`** sees and changes the variables around it. A `var` or function that is new in it becomes global, except in
  strict code, where it stays inside.
- **Native addons** (`.node` files) load on systems with glibc, by [Node-API](https://nodejs.org/api/n-api.html). Those that
  use V8 or libuv themselves do not, and external buffers are refused, which Node-API allows: addons copy instead. The static
  build for other systems, such as Alpine, loads none. Many packages have a WebAssembly build for that case.

## Modules of Node

`assert`, `async_hooks`, `buffer`, `child_process`, `console`, `constants`, `crypto`, `diagnostics_channel`, `dns`, `events`,
`fs`, `http`, `https`, `module`, `net`, `os`, `path`, `perf_hooks`, `process`, `punycode`, `querystring`, `readline`, `stream`,
`string_decoder`, `timers`, `tls`, `tty`, `url`, `util`, `vm`, `wasi`, `worker_threads` and `zlib`.

A context of `vm` has its own global names, but shares `Array`, `Object` and what else belongs to the language with the program. What
`let` and `const` declare at the top of a script is not there for the next script in the same context, and there are no timeouts.

## What is left out

A package manager, bundler and test runner, HTTP/2, UDP sockets, `node:test`, ciphers and keys of `node:crypto`, the
newer decorators, and `Temporal`. What is missing says so when a program calls it.

## Test suites

| | |
|---|---|
| [test262](https://github.com/tc39/test262), the language | 39,127 of 42,605 pass; `tests/test262/failing.txt` lists the rest |
| [Node 22's own tests](https://github.com/nodejs/node/tree/v22.23.4/test/parallel), without those of modules that Bless leaves out | 1,498 of 2,752 pass; `tests/node/passing.txt` lists them |
| [TypeScript's own tests](https://github.com/microsoft/TypeScript/tree/v5.9.3/tests/cases), for its compiler | 11,856 of 12,068 files become what TypeScript makes of them; most of the others are no valid programs |
| [WebAssembly 2.0](https://github.com/WebAssembly/spec) | all of the core tests, with SIMD |
| [JavaScript Promise Integration](https://github.com/WebAssembly/js-promise-integration) | `WebAssembly.Suspending`, `WebAssembly.promising` and `WebAssembly.SuspendError`; `tests/command/programs/wasm_jspi.mjs` checks them against Node |

About 12,000 files of test262 are not run: `Temporal`, shared memory and a few
proposals. `tests/test262/run.mjs` says which.
