// The additions to `node:fs`: glob, openAsBlob, disposables, and lchmod's absence.
import {
  glob, globSync, openAsBlob, mkdtempDisposableSync, lchmod, lchmodSync, rmSync, mkdirSync, writeFileSync, symlinkSync,
} from "node:fs";
import { glob as promiseGlob, mkdtempDisposable } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { Buffer } from "node:buffer";

const root = "/tmp/bless-glob-test";
rmSync(root, { recursive: true, force: true });
mkdirSync(`${root}/a/symlink/dir`, { recursive: true });
mkdirSync(`${root}/a/b`, { recursive: true });
writeFileSync(`${root}/a/b/c.txt`, "see");
writeFileSync(`${root}/a/d.js`, "see");
writeFileSync(`${root}/top.txt`, "see");
symlinkSync("dir", `${root}/a/symlink/link`);

const show = (label, value) => console.log(label, JSON.stringify(value));
show("lchmod", [typeof lchmod, typeof lchmodSync, "lchmod" in (await import("node:fs")).promises]);
show("star", globSync("*", { cwd: root }).sort());
show("deep", globSync("**/*.txt", { cwd: root }).sort());
show("braces", globSync("a/{b,d.*}", { cwd: root }).sort());
show("extglob", globSync("a/+(b|d.*)", { cwd: root }).sort());
show("dots", globSync("**", { cwd: root }).sort());
show("through", globSync("a/symlink/link", { cwd: root }));
show("trailing", globSync("a/*/", { cwd: root }).sort());
show("url", globSync("a/b/*", { cwd: pathToFileURL(root) }).sort());
show("abs", globSync(`${root}/*.txt`, { cwd: root }).sort());
show("excluded", globSync("a/**", { cwd: root, exclude: ["**/*.txt"] }).sort());
show("excluded-fn", globSync("a/*", { cwd: root, exclude: (name) => name === "a/b" }).sort());
const dirents = globSync("a/*", { cwd: root, withFileTypes: true });
show("dirents", dirents.map((d) => `${d.constructor.name}:${d.name}`).sort());
show("callback", await new Promise((resolve, reject) => {
  glob("a/**/*.txt", { cwd: root }, (error, matches) => (error ? reject(error) : resolve(matches.sort())));
}));
const collected = [];
for await (const item of promiseGlob("**/*.txt", { cwd: root })) collected.push(item);
show("promises", collected.sort());
const blob = await openAsBlob(`${root}/top.txt`, { type: "text/plain" });
show("blob", [blob.constructor.name, blob.size, blob.type, await blob.text()]);
const disposable = mkdtempDisposableSync(`${root}/tmp-`);
const disposablePath = disposable.path;
disposable[Symbol.dispose]();
const asyncDisposable = await mkdtempDisposable(`${root}/tmp-`);
const asyncPath = asyncDisposable.path;
await asyncDisposable[Symbol.asyncDispose]();
const { existsSync } = await import("node:fs");
show("disposables", [typeof disposablePath, existsSync(disposablePath), typeof asyncPath, existsSync(asyncPath)]);
for (const run of [
  () => globSync(5),
  () => globSync("*", { exclude: "*" }),
  () => globSync("*", { exclude: [5] }),
]) {
  try {
    run();
    show("bad", "no-throw");
  } catch (error) {
    show("bad", `${error.code} ${error.message}`);
  }
}
rmSync(root, { recursive: true, force: true });
show("done", true);
