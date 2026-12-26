// What a program may do wrong with the runtime is an error of the program and never the end of the process.
import zlib from "node:zlib"; import net from "node:net"; import readline from "node:readline"; import rlp from "node:readline/promises"; import { EventEmitter } from "node:events"; import fs from "node:fs";
const tried = (name, f) => { try { const got = f(); console.log(name, typeof got === "object" && got ? got.constructor?.name : got); } catch (e) { console.log(name, e.name, e.code ?? ""); } };
tried("unzipSync", () => zlib.unzipSync(new Uint8Array(0))); tried("Socket", () => new net.Socket({ fd: -1 }));
tried("history", () => readline.promises.Interface.name);
const written = []; const out = { write(s) { written.push(s); return true; } }; readline.cursorTo(out, 1e21, 5); readline.moveCursor(out, 2 ** 40, -(2 ** 40)); readline.cursorTo(out, 3); console.log(JSON.stringify(written));
tried("read", () => fs.readSync(0, Buffer.alloc(4), 0, 2 ** 40));
const view = new Uint8Array([1, 2, 3, 4]).subarray(1, 3); Object.defineProperties(view, { byteLength: { value: 1000 }, byteOffset: { value: -5 }, length: { value: 1e9 } }); tried("view", () => Buffer.from(view.buffer, 1, 2).toString("hex"));
const unzip = zlib.createUnzip(); unzip.on("error", (e) => console.log("unzip", e.code)); unzip.on("end", () => console.log("unzip end")); unzip.resume(); unzip.end(Buffer.alloc(0));
