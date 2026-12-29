---
title: Install
description: Install Bless with mise or a script, and run a program.
group: Start
order: 1
---

Linux on x86-64 or arm64. With [mise](https://mise.jdx.dev):

```sh
mise use -g 'github:ryuzcorp/bless[prerelease=true]'
```

Or into `/usr/local/bin` or `~/.local/bin`:

```sh
curl -fsSL https://raw.githubusercontent.com/ryuzcorp/bless/main/scripts/install.sh | sh -s -- --beta
```

Both check the download against the release's `SHA256SUMS`. `gh attestation verify FILE --repo ryuzcorp/bless` shows that a
file was built here. There are only betas so far; both commands ask for the newest. mise takes a release a day after it
came out, unless you name it: `'github:ryuzcorp/bless[prerelease=true]@0.1.0-beta.8`.

There are two files for Linux: `bless-VERSION-linux-ARCH.tar.gz` needs glibc 2.31 or newer, which is Debian 11, Ubuntu 20.04
and everything newer; `bless-VERSION-linux-ARCH-musl.tar.gz` is statically linked and runs anywhere, including Alpine and
older systems. Both the script and mise take the first on glibc and the second everywhere else.

## Run a program

```sh
bless app.ts                        # a file
bless -e 'console.log(1 + 1)'       # code
bless --watch app.ts                # again after each change
```

A program is made of ES modules, and needs no `"type": "module"` to say so. CommonJS is for the packages in
`node_modules`, for files that end with `.cjs`, and for a package.json that asks for it.

Bless installs no packages and runs no `package.json` scripts. [Nub](nub.md) does.
