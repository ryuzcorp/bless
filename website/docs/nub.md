---
title: Use it with Nub
description: Nub brings scripts and packages. One line in nub.jsonc makes it run them on Bless.
---

[Nub](https://nubjs.com) installs packages and runs files and scripts on the Node that you have. Its setting
[`nodeExecutable`](https://nubjs.com/docs/config#nodeexecutable) can name Bless instead.

## Set it up

With `bless` in your `PATH`, put this next to `package.json`:

```jsonc title="nub.jsonc"
{ "nodeExecutable": "$(which bless)" }
```

It names no path of your machine, so commit it. For all of your projects, put it into `~/.config/nub/nub.jsonc`. To
check it:

```sh
nub -p process.versions.bless
```

## A server

```sh
nub add hono @hono/node-server
```

```ts title="server.ts"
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

## Build tools

Many build tools are native addons (`.node` files), which Bless does not load. Most of those have a WebAssembly build too, and take
it when it is installed:

```sh
nub install --cpu x64,wasm32 --os linux      # arm64,wasm32 on arm64
```

We tried these in December 2026:

| Works on Bless | With its WebAssembly build | Needs Node |
|---|---|---|
| `tsc`, ESLint, Prettier, esbuild, tsx | Vite 8, Vitest, Astro and [Blume](https://useblume.dev), which makes this site | oxlint |

Rollup and Lightning CSS have theirs under another name. In `package.json`:

```json
{ "overrides": { "rollup": "npm:@rollup/wasm-node", "lightningcss": "npm:lightningcss-wasm" } }
```

Bless has no compiler for machine code, so builds take longer than on Node: this site takes a minute and a half instead of
eight seconds. For a tool that needs Node, name it for that one command. The variable comes before `nub.jsonc`:

```sh
NODE_EXECUTABLE=$(which node) nub run lint
```

## Good to know

- To Nub and to programs, Bless is Node 22. If the project pins another version, Nub warns and uses Bless.
- Nub installs native addons for the Node that it runs on, and installs again when that changes.
