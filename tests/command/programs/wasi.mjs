// `node:wasi`, called the way a module calls it: numbers and places in a memory.
import { WASI } from "node:wasi";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = mkdtempSync(join(tmpdir(), "wasi-"));
writeFileSync(join(root, "a.txt"), "hello world");
const memory = new WebAssembly.Memory({ initial: 1 });
const wasi = new WASI({ version: "preview1", args: ["prog", "ż"], env: { A: "1", B: "two" }, preopens: { "/box": root } });
wasi.initialize({ exports: { memory } });
const w = wasi.wasiImport, view = new DataView(memory.buffer), bytes = new Uint8Array(memory.buffer);
const put = (at, text) => { const b = new TextEncoder().encode(text); bytes.set(b, at); return b.length; };
const text = (at, length) => new TextDecoder().decode(bytes.slice(at, at + length));
const u32 = (at) => view.getUint32(at, true), RIGHTS = 0xfffffffn;
const open = (name, how, rights = RIGHTS) => [w.path_open(3, 1, 100, put(100, name), how, rights, rights, 0, 40), u32(40)];
const list = (at, length) => { view.setUint32(0, at, true); view.setUint32(4, length, true); return [0, 1]; };

console.log(Object.keys(wasi.getImportObject()), w.args_sizes_get(0, 4), u32(0), u32(4), w.args_get(16, 200), text(u32(16), 8).replaceAll("\0", "|"));
console.log(w.environ_sizes_get(0, 4), u32(0), u32(4), w.environ_get(16, 200), text(200, 10).replaceAll("\0", "|"));
console.log(w.fd_prestat_get(3, 0), u32(4), w.fd_prestat_dir_name(3, 200, u32(4)), text(200, 4), w.fd_prestat_get(4, 0));

const [opened, fd] = open("a.txt", 0);
console.log(opened, fd, w.fd_read(fd, ...list(300, 5), 8), u32(8), text(300, 5));
console.log(w.fd_seek(fd, 1n, 1, 48), view.getBigUint64(48, true), w.fd_read(fd, ...list(300, 50), 8), u32(8), text(300, 5), w.fd_seek(fd, -3n, 2, 48), view.getBigUint64(48, true));
console.log(w.fd_pread(fd, ...list(300, 4), 6n, 8), text(300, 4), w.fd_filestat_get(fd, 400), view.getUint8(416), view.getBigUint64(432, true), w.fd_close(fd), w.fd_close(fd));

const [made, out] = open("b.txt", 1 | 8);
put(300, "written");
console.log(made, w.fd_write(out, ...list(300, 7), 8), u32(8), w.fd_write(out, ...list(300, 3), 8), w.fd_sync(out), w.fd_close(out), readFileSync(join(root, "b.txt"), "utf8"));
console.log(open("none", 0)[0], open("../x", 0)[0], open("a.txt", 1 | 4)[0], open("a.txt", 2)[0], w.fd_read(77, 0, 1, 8));
console.log(w.path_create_directory(3, 100, put(100, "dir")), w.path_rename(3, 100, put(100, "b.txt"), 3, 200, put(200, "dir/c.txt")), existsSync(join(root, "dir/c.txt")));
console.log(w.path_remove_directory(3, 100, put(100, "dir")), w.path_unlink_file(3, 100, put(100, "dir/c.txt")), w.path_remove_directory(3, 100, put(100, "dir")));
console.log(w.path_filestat_get(3, 1, 100, put(100, "a.txt"), 400), view.getUint8(416), w.path_filestat_get(3, 1, 100, put(100, "zz"), 400));

console.log(w.fd_readdir(3, 1000, 500, 0n, 8));
const names = [];
for (let at = 1000; at < 1000 + u32(8); at += 24 + u32(at + 16)) names.push(`${text(at + 24, u32(at + 16))}:${view.getUint8(at + 20)}`);
console.log(names.sort().join());
console.log(w.clock_time_get(0, 0n, 48), Math.abs(Number(view.getBigUint64(48, true) / 1000000n) - Date.now()) < 1000, w.clock_time_get(1, 0n, 48), w.random_get(500, 16), bytes.slice(500, 516).some((b) => b !== 0), w.sched_yield());
for (const bad of [{}, { version: "x" }]) try { new WASI(bad); } catch (error) { console.log(error instanceof TypeError); }
rmSync(root, { recursive: true });

const shared = new WebAssembly.Memory({ initial: 1, maximum: 3, shared: true });
const before = shared.buffer;
console.log(before instanceof SharedArrayBuffer, shared.grow(1), shared.buffer.byteLength, before.byteLength > 0);
try { new WebAssembly.Memory({ initial: 1, shared: true }); } catch (error) { console.log(error.name); }
