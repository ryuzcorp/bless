---
title: Use it with Nub
description: Nub brings scripts and packages. One line in nub.jsonc, or one variable, makes it run them on Bless.
group: Start
order: 2
---

[Nub](https://nubjs.com) installs packages and runs files and scripts on the Node that you have. Its setting
[`nodeExecutable`](https://nubjs.com/docs/config#nodeexecutable) can name Bless instead, and so can the variable
`NODE_EXECUTABLE`. Both need `bless` in your `PATH`.

## For a project

Put this next to `package.json`:

`nub.jsonc`:

```jsonc
{ "nodeExecutable": "$(which bless)" }
```

It names no path of your machine, so commit it. For all of your projects, put it into `~/.config/nub/nub.jsonc`.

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
nub -p process.versions.bless      # 0.1.0-beta.3, or undefined on Node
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

## Build tools

Many build tools are native addons (`.node` files), which Bless does not load. Most of those have a WebAssembly build too, and take
it when it is installed:

```sh
nub install --cpu x64,wasm32 --os linux      # arm64,wasm32 on arm64
```

We tried these in December 2026:

| Works on Bless | With its WebAssembly build | Needs Node |
|---|---|---|
| `tsc`, ESLint, Prettier, esbuild, tsx | Vite 8, Vitest, Astro and [Blume](https://useblume.dev) | oxlint |

Rollup and Lightning CSS have theirs under another name. In `package.json`:

```json
{ "overrides": { "rollup": "npm:@rollup/wasm-node", "lightningcss": "npm:lightningcss-wasm" } }
```

Bless has no compiler for machine code, so builds take longer than on Node: a site of ten pages with Blume took a minute and a half
instead of eight seconds. For a tool that needs Node, name it for that one command:

```sh
NODE_EXECUTABLE=$(which node) nub run lint
```

## Good to know

- To Nub and to programs, Bless is Node 22. If the project pins another version, Nub warns and uses Bless.
- In GitHub Actions, `nubjs/setup-nub` sets `NODE_EXECUTABLE` to Node when you give it a `node-version`. Leave that out, or
  `nub.jsonc` has no say.
- Nub installs native addons for the Node that it runs on, and installs again when that changes.
