// `node:fs`: every kind of operation once, with a callback, with a promise and without, and what it refuses.
import fs from "node:fs";
import { open, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspect, promisify } from "node:util";

const dir = fs.mkdtempSync(join(tmpdir(), "żółw-"));
const at = (name) => join(dir, name);
const said = (text) => String(text).replaceAll(dir, "DIR");
const tell = (name, run) => { try { console.log(name, run()); } catch (e) { console.log(name, e.name, e.code, said(e.message)); } };

tell("write", () => fs.writeFileSync(at("a"), "hello"));
tell("append", () => { fs.appendFileSync(at("a"), " you", { flush: true }); return fs.readFileSync(at("a"), "utf8"); });
tell("stat", () => { const s = fs.statSync(at("a")); return [s.isFile(), s.isDirectory(), s.size, (s.mode & 0o111).toString(8), Object.keys(s).join(), s.mtime instanceof Date]; });
tell("bigint", () => { const s = fs.statSync(at("a"), { bigint: true }); return [s.size, s.mtimeNs / 1000000n === s.mtimeMs, s.isFile()]; });
tell("mkdir", () => said(fs.mkdirSync(at("x/y/z"), { recursive: true })));
tell("cp", () => { fs.cpSync(at("a"), at("x/y/b")); fs.cpSync(at("x"), at("w"), { recursive: true }); return fs.readdirSync(dir, { recursive: true }).sort(); });
tell("types", () => fs.readdirSync(dir, { withFileTypes: true }).map((e) => [e.name, e.isFile(), e.isDirectory(), e.parentPath === dir]).sort());
tell("links", () => { fs.symlinkSync("a", at("l")); return [fs.readlinkSync(at("l")), fs.lstatSync(at("l")).isSymbolicLink(), fs.statSync(at("l")).isFile(), said(fs.realpathSync(at("l")))]; });
tell("copy over a link", () => { fs.mkdirSync(at("target")); fs.symlinkSync("target", at("over")); fs.cpSync(at("a"), at("over")); return fs.lstatSync(at("over")).isFile(); });
tell("mode", () => { fs.chmodSync(at("a"), "600"); return (fs.statSync(at("a")).mode & 0o777).toString(8); });
tell("times", () => { fs.utimesSync(at("a"), 12.5, new Date(13000)); const s = fs.statSync(at("a")); return [s.atimeMs, s.mtimeMs, s.mtime.toISOString()]; });
tell("descriptor", () => {
  const fd = fs.openSync(at("a"), "r+"), into = Buffer.alloc(4), n = fs.readSync(fd, into, { position: 1 });
  fs.writeSync(fd, "J", 0); fs.ftruncateSync(fd, 3); fs.futimesSync(fd, 5, 6);
  const { size, mtimeMs } = fs.fstatSync(fd);
  fs.closeSync(fd);
  return [n, String(into), size, mtimeMs, fs.readFileSync(at("a"), "utf8")];
});
tell("flags", () => { for (const [flag, text] of [["w", "one"], ["a", "two"], ["r+", "O"]]) { const fd = fs.openSync(at("f"), flag); fs.writeSync(fd, text); fs.closeSync(fd); } return fs.readFileSync(at("f"), "latin1"); });
tell("vector", () => { const fd = fs.openSync(at("v"), "w+"), into = [Buffer.alloc(2), Buffer.alloc(3)]; const written = fs.writevSync(fd, [Buffer.from("ab"), Buffer.from("cde")]); const read = fs.readvSync(fd, into, 0); fs.closeSync(fd); return [written, read, into.map(String)]; });
tell("view", () => { fs.writeFileSync(at("dv"), new DataView(new TextEncoder().encode("view").buffer, 1)); return fs.readFileSync(at("dv"), "utf8"); });
tell("directory", () => { const d = fs.opendirSync(at("w")), e = d.readSync(), end = d.readSync(); d.closeSync(); return [e.name, e.isDirectory(), end]; });
tell("statfs", () => Object.keys(fs.statfsSync("/")).slice(0, 2));

for (const [name, run] of Object.entries({
  missing: () => fs.readFileSync(at("no")), quiet: () => fs.statSync(at("no"), { throwIfNoEntry: false }), exists: () => [fs.existsSync(at("a")), fs.existsSync(at("no"))], type: () => fs.readFileSync(true), nul: () => fs.readFileSync("a\0b"),
  encoding: () => fs.readFileSync(at("a"), "nope"), flag: () => fs.openSync(at("a"), 5n), there: () => fs.openSync(at("a"), "wx"), mode: () => fs.chmodSync(at("a"), "9"), range: () => fs.readSync(0, Buffer.alloc(2), 0, 3),
  descriptor: () => fs.closeSync(-1), data: () => fs.writeFileSync(at("a"), { a: 1 }), directory: () => fs.rmSync(at("x")), full: () => fs.rmdirSync(at("x")), file: () => fs.rmdirSync(at("a")), unlink: () => fs.unlinkSync(at("no")),
  rename: () => fs.renameSync(at("no"), at("q")), nobody: () => fs.readFile(at("a")), read: () => fs.readFileSync(dir),
})) tell(`refused: ${name}`, run);
for (const to of ["x/in", "q"]) try { fs.cpSync(at("x"), at(to), { recursive: to !== "q" }); } catch (e) { console.log(e.code); }
// An error with letters beyond ASCII in its path, which `inspect` colours.
try { fs.readFileSync(at("no")); } catch (e) { console.log(inspect(e, { colors: true }).includes("żółw-")); }

fs.readFile(at("a"), "utf8", (e, text) => {
  console.log("callback", e, text);
  fs.stat(at("no"), async (e) => {
    console.log("callback", e.errno, e.syscall);
    console.log(await promisify(fs.exists)(at("a")), await promisify(fs.read)(fs.openSync(at("a")), Buffer.alloc(3), 0, 3, 0));
    const file = await open(at("h"), "w+");
    console.log(await file.write("abc"), (await file.stat()).size, await file.read(Buffer.alloc(3), 0, 3, 0));
    file.on("close", () => { console.log("closed"); });
    await file.close();
    await file.read().catch((e) => { console.log(file.fd, e.code, e.message); });
    for await (const entry of await fs.promises.opendir(at("w"))) console.log("entry", entry.name);
    console.log(await readFile(at("h"), "utf8"), (await stat(at("h"))).isFile());
    await readFile(at("no")).catch((e) => { console.log(said(e.message)); });
    const controller = new AbortController(), reading = readFile(at("a"), { signal: controller.signal });
    controller.abort();
    await reading.catch((e) => { console.log(e.name, e.code); });
    for await (const line of (await open(at("h"))).readLines()) console.log("line", line);
    fs.rmSync(dir, { recursive: true });
    console.log(fs.existsSync(dir));
  });
});
