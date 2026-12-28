// Files written piece by piece, and lines read from sockets and from further pipes of a child.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import * as fs from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";

const dir = mkdtempSync(join(tmpdir(), "pieces-"));
const file = join(dir, "file");
const show = (what) => console.log(what, readFileSync(file, "utf8"));
await fs.writeFile(file, Readable.from(["a", "b"])); show("stream");
await fs.writeFile(file, new Response("web").body); show("web stream");
await fs.appendFile(file, (function* () { yield "x"; yield Buffer.from("y"); })()); show("appended");
const open = await fs.open(file, "w");
await open.writeFile((async function* () { yield "1"; yield "2"; })());
await open.close(); show("open file");
await fs.writeFile(file, ["6869"], "hex"); show("encoding");
for (const [to, what] of [[file, [1]], [join(dir, "no", "file"), ["a"]], [file, {}]]) await fs.writeFile(to, what).catch((error) => console.log(error.code));
const stop = new AbortController();
await fs.writeFile(file, (function* () { yield "q"; stop.abort(); yield "r"; })(), { signal: stop.signal }).catch((error) => console.log(error.name)); show("stopped");
rmSync(dir, { recursive: true });

const child = spawn("sh", ["-c", "cat >/dev/null; echo first >&3; sleep 0.1; echo last >&3"], { stdio: ["pipe", "inherit", "inherit", "pipe"] });
const closed = new Promise((done) => child.on("close", done));
child.stdin.end("x");
for await (const line of createInterface(child.stdio[3])) console.log("child", line);
console.log("closed", await closed);

const server = net.createServer((socket) => socket.end("one\ntwo\n")).listen(0, "127.0.0.1", async () => {
  for (const how of [(socket) => createInterface(socket), (socket) => createInterface({ input: socket })])
    for await (const line of how(net.connect(server.address().port, "127.0.0.1"))) console.log("socket", line);
  server.close();
});
process.stdin.setMaxListeners(0);
console.log("stdin", process.stdin.getMaxListeners());
