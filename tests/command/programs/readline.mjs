// `node:readline` and `node:readline/promises` beside Node's output.
process.env.TERM = "xterm";
import { EventEmitter } from "node:events";
import { open, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import rl from "node:readline";
import rlp from "node:readline/promises";
import { PassThrough } from "node:stream";

console.log("exports", Object.keys(rl).sort().join(","));
console.log("p_exports", Object.keys(rlp).sort().join(","));
console.log("same_promises", rl.promises === rlp);
console.log("lengths", rl.Interface.length, rl.createInterface.length, rlp.Readline.length);

// Cursor helpers
const sink = { buf: "", write(s) { this.buf += s; return true; } };
console.log("null", rl.clearLine(null, 0), rl.clearScreenDown(null), rl.cursorTo(null, 1), rl.moveCursor(null, 1, 1));
rl.clearLine(sink, -1);
rl.clearLine(sink, 0);
rl.clearLine(sink, 1);
rl.clearScreenDown(sink);
rl.cursorTo(sink, 2);
rl.cursorTo(sink, 3, 4);
rl.moveCursor(sink, -2, 3);
console.log("ansi", JSON.stringify(sink.buf));

// emitKeypressEvents
const kpStream = new PassThrough();
const kpOut = [];
rl.emitKeypressEvents(kpStream);
kpStream.on("keypress", (s, k) => kpOut.push([s ?? null, k.name ?? null, k.ctrl, k.meta, k.shift]));
kpStream.write("aB\x01\x1b[D\x1bf\r\n");
console.log("keypress", JSON.stringify(kpOut));

// Terminal line editing, word nav, history, tab completion
const input = new PassThrough();
const output = new PassThrough();
const iface = rl.createInterface({
  input,
  output,
  terminal: true,
  history: [],
  removeHistoryDuplicates: true,
  completer: (line) => [["hello", "help", "world"].filter((w) => w.startsWith(line)), line],
});
console.log("instanceof", iface instanceof EventEmitter, iface instanceof rl.Interface, iface.terminal, iface.crlfDelay);
const lines = [];
iface.on("line", (l) => lines.push(l));
iface.write("foo bar.hop/zoo");
iface.write("", { ctrl: true, name: "a" });
const cursors = [iface.cursor];
for (const _ of [0, 1, 2, 3, 4, 5]) { iface.write("", { meta: true, name: "f" }); cursors.push(iface.cursor); }
for (const _ of [0, 1, 2, 3, 4, 5]) { iface.write("", { meta: true, name: "b" }); cursors.push(iface.cursor); }
console.log("word_cursors", cursors.join(","));
iface.write("", { ctrl: true, name: "k" });
iface.write("he");
iface.write("", { name: "tab" });
console.log("tab", iface.line, iface.cursor);
iface.write("", { name: "return" });
iface.write("alpha");
iface.write("", { name: "return" });
iface.write("", { name: "up" });
console.log("hist_up", iface.line);
iface.write("", { name: "up" });
console.log("hist_up2", iface.line);
iface.write("", { name: "down" });
console.log("hist_down", iface.line);
console.log("history", JSON.stringify(iface.history));
console.log("lines", JSON.stringify(lines));
iface.close();

// question with AbortSignal & pause/resume
const qIn = new PassThrough();
const qIface = rl.createInterface({ input: qIn, terminal: false });
const events = [];
qIface.on("pause", () => events.push("pause"));
qIface.on("resume", () => events.push("resume"));
qIface.on("close", () => events.push("close"));
qIface.pause();
qIface.resume();
const ac = new AbortController();
let qAns = "none";
qIface.question("q1? ", { signal: ac.signal }, (a) => { qAns = a; });
ac.abort();
qIn.write("skip\n");
qIface.question("q2? ", (a) => { qAns = a; });
qIn.write("yes\n");
qIface.close();
console.log("question_cb", qAns, events.join(","));

// readline/promises Interface + Readline + asyncIterator + FileHandle.readLines
const pIn = new PassThrough();
const pIface = rlp.createInterface({ input: pIn, terminal: false });
console.log("p_inst", pIface instanceof rlp.Interface, pIface instanceof rl.Interface);
const qPromise = pIface.question("name? ");
pIn.write("bless\n");
console.log("question_p", await qPromise);
pIface.close();

const prlStream = new PassThrough();
const prlChunks = [];
prlStream.on("data", (d) => prlChunks.push(d.toString()));
const prl = new rlp.Readline(prlStream);
prl.cursorTo(1).moveCursor(2, 0).clearLine(0).rollback();
prl.cursorTo(0).clearScreenDown();
await prl.commit();
console.log("prl", JSON.stringify(prlChunks.join("")));

const iterIn = new PassThrough();
const iterRl = rl.createInterface({ input: iterIn, crlfDelay: Infinity });
iterIn.end("first\r\nsecond\nthird");
const got = [];
for await (const line of iterRl) got.push(line);
console.log("iter", JSON.stringify(got));

const tmp = join(tmpdir(), `rl-test-${process.pid}.txt`);
await writeFile(tmp, "L1\r\nL2\nL3\n");
const fh = await open(tmp, "r");
const flines = [];
for await (const line of fh.readLines()) flines.push(line);
await fh.close();
await unlink(tmp);
console.log("readLines", JSON.stringify(flines));
