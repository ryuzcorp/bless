---
title: Install
description: Build Bless, and run a program.
---

There is no release yet. Build it with [Blood](https://blood-lang.org) 0.0.22, clang and git, on Linux on x86-64 or
arm64:

```sh
git clone https://github.com/ryuzcorp/bless
cd bless
./scripts/build.sh                  # bin/bless, one file that needs nothing else
cp bin/bless ~/.local/bin/
```

## Run a program

```sh
bless app.ts                        # a file
bless -e 'console.log(1 + 1)'       # code
bless --watch app.ts                # again after each change
```

A program is made of ES modules, and needs no `"type": "module"` to say so. CommonJS is for the packages in
`node_modules`, for files that end with `.cjs`, and for a package.json that asks for it.

Bless installs no packages and runs no `package.json` scripts. [Nub](/nub) does.
