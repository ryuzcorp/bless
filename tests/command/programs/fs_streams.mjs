import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pipeline } from "node:stream/promises"; import { once } from "node:events";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "streams-")), file = path.join(dir, "a.bin");
const out = fs.createWriteStream(file);
for (let i = 0; i < 20; i++) out.write(Buffer.alloc(50_000, i));
out.end(); await once(out, "close");
console.log(out.bytesWritten, fs.statSync(file).size, out.path === file, out.fd);
const sizes = []; for await (const piece of fs.createReadStream(file)) sizes.push(piece.length); console.log(sizes.length, sizes[0], sizes.at(-1));
const part = fs.createReadStream(file, { start: 49_998, end: 50_001 }); console.log((await part.toArray())[0], part.bytesRead, part.pending);
// A read takes all that was asked for.
const fd = fs.openSync(file), big = Buffer.alloc(200_000); console.log(fs.readSync(fd, big), fs.readSync(fd, big, 0, 100_000), big[199_999]); fs.closeSync(fd);
const asked = []; await fs.createReadStream(file, { highWaterMark: 400_000, fs: { ...fs, read(...a) { asked.push(a[3]); return fs.read(...a); } } }).toArray(); console.log(asked);
const over = fs.createWriteStream(file, { flags: "r+", start: 2 }); over.write("ab"); over.write("cd"); over.end("e"); await once(over, "close"); console.log(fs.readFileSync(file).subarray(0, 9));
const handle = await fs.promises.open(file, "r"); const s = handle.createReadStream({ end: 3 }); console.log((await s.toArray())[0], handle.fd);
await pipeline(fs.createReadStream(file), fs.createWriteStream(path.join(dir, "b"), { flush: true })); console.log(fs.readFileSync(path.join(dir, "b")).equals(fs.readFileSync(file)));
fs.createReadStream(path.join(dir, "no")).on("error", (e) => { console.log(e.code, e.syscall); fs.rmSync(dir, { recursive: true }); });
for (const f of [() => fs.createReadStream(file, { start: 3, end: 1 }), () => fs.createReadStream(file, 1), () => fs.createWriteStream(file, { fs: { open() {} } }), () => fs.createReadStream(file, { fd: "x" })]) try { f(); } catch (e) { console.log(e.code, e.message); }
