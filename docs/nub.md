---
title: Use it with Nub
description: Nub brings scripts and packages. One command makes it run them on Bless.
group: Start
order: 2
---

[Nub](https://nubjs.com) installs packages and runs files and scripts on the Node that you have. Its setting
[`nodeExecutable`](https://nubjs.com/docs/config#nodeexecutable) can name Bless instead, and so can the variable
`NODE_EXECUTABLE`. Both need `bless` in your `PATH`.

## For all of your projects

```sh
bless --setup-nub
```

It writes `nodeExecutable` into `~/.config/nub/nub.jsonc`. What is there already stays as it is. The static build also writes two
lines for [build tools](#build-tools) into `~/.npmrc`; the one for glibc takes them out if an older Bless wrote them. Run
`nub install` again in projects that you have.

## For one project

Put this next to `package.json`:

`nub.jsonc`:

```jsonc
{ "nodeExecutable": "$(which bless)" }
```

It names no path of your machine, so commit it.

## For your shell

To develop on Bless without a file in the project, set the variable instead:

```sh
export NODE_EXECUTABLE=$(which bless)
nub server.ts
nub run dev
```

It holds for every project until you close the shell or `unset NODE_EXECUTABLE`. In `~/.bashrc` or `~/.zshrc` it holds for
every new one. For one command, put it in front:

```sh
NODE_EXECUTABLE=$(which bless) nub run test
```

The variable comes before every `nub.jsonc`. Nobody else gets it, so a project that is meant to run on Bless wants the file.

## Check it

```sh
nub -p process.versions.bless      # 0.1.0-beta.7, or undefined on Node
```

## A server

```sh
nub add hono @hono/node-server
```

`server.ts`:

```ts
import { Hono } from "hono";
import { serve } from "@hono/node-server";

const app = new Hono();
app.get("/", (c) => c.json({ hello: "Bless" }));
serve({ fetch: app.fetch, port: 3000 });
```

```sh
nub server.ts
nub watch server.ts      # again after each change of a file that it loads
```

Scripts of `package.json`, and whatever a program starts as `node`, run on Bless too.

## Start a project

```sh
nub create vite my-app       # or hono, astro, svelte, vue, react-router, next-app, ...
cd my-app
nub install
nub run dev
```

In December 2026 we ran 55 programs of npm that make projects or do such work, on Bless and on Node. Five fail on Node too. Of the
other 50, 48 did the same on Bless, without native addons. The last two, `create-payload-app` and Storybook, need them, and work on glibc now.

## Build tools

Many build tools are native addons (`.node` files), which load on systems with glibc. The static build for other systems loads
none, but most have a build in WebAssembly too. Nub installs that beside the native one when `~/.npmrc` has these two lines,
which `bless --setup-nub` of the static build writes:

```ini
supportedArchitectures={"cpu":["current","wasm32"]}
packageExtensions={"rollup@4":{"dependencies":{"@rollup/wasm-node":"4"}},"rollup@5":{"dependencies":{"@rollup/wasm-node":"5"}},"lightningcss":{"dependencies":{"lightningcss-wasm":"1"}}}
```

The first is for packages that find their WebAssembly themselves, the second for Rollup and Lightning CSS, where Bless takes it.
Node still takes the native ones. `npm` says that it does not know these lines, and goes on. If a tool says that it cannot find its
native binding, or `@rolldown/binding-wasm32-wasi`, the lines are missing, or `nub install` has not run since.

| On all systems | With the build in WebAssembly, or native on glibc | Only on glibc |
|---|---|---|
| `tsc`, `vue-tsc`, ESLint, Prettier, esbuild, tsx, `npm`, `pnpm` | Vite 8 with React, Vue or Svelte, React Router, Astro, SvelteKit, Hono on Cloudflare, Vitest, Jest with jsdom, webpack, Rollup, Tailwind CSS | Next.js, oxlint, Prisma, sharp, better-sqlite3 |

Native tools run as fast as on Node. JavaScript does not, because Bless has no compiler for machine code. On glibc, with small
projects:

| | Bless | Node |
|---|---|---|
| `next build` | 1.4 s | 1.2 s |
| `vite build`, React | 0.5 s | 0.3 s |
| `astro build` | 0.9 s | 0.5 s |
| `oxlint`, 200 files | 0.03 s | 0.05 s |
| `next dev`, one request | 150 ms | 11 ms |

If something needs Node, name it for that one command:

```sh
NODE_EXECUTABLE=$(which node) nub run lint
```

## Good to know

- To Nub and to programs, Bless is Node 22. If the project pins another version, Nub warns and uses Bless.
- In GitHub Actions, `nubjs/setup-nub` sets `NODE_EXECUTABLE` to Node when you give it a `node-version`. Leave that out, or
  `nub.jsonc` has no say.
- Nub installs native addons for the Node that it runs on, and installs again when that changes.
