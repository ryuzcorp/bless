// `fs.watch`, `fs.watchFile`, `fs.unwatchFile`, and `fs.promises.watch` beside Node's output.
import fs from "node:fs";
import { watch as pwatch } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = fs.mkdtempSync(join(tmpdir(), "bless-watch-"));
const sub = join(dir, "sub");
const file = join(dir, "a.txt");
fs.mkdirSync(sub);
fs.writeFileSync(file, "initial");

const errs = [];
for (const fn of [
  () => fs.watch(123),
  () => fs.watchFile(file),
  () => fs.watchFile(file, {}, "bad"),
  () => fs.watch(join(dir, "missing")),
]) {
  try { fn(); errs.push("ok"); } catch (e) { errs.push(e.code); }
}
console.log("errs", errs.join(","));

// fs.watch on file
const fileEvent = await new Promise((resolve) => {
  const w = fs.watch(file);
  w.on("change", (ev, name) => { w.close(); resolve([ev, name]); });
  setTimeout(() => fs.writeFileSync(file, "updated"), 30);
});
console.log("file_watch", fileEvent.join(":"));

// fs.watch recursive on directory
const recEvent = await new Promise((resolve) => {
  const w = fs.watch(dir, { recursive: true });
  w.on("change", (ev, name) => {
    if (name === join("sub", "b.txt")) { w.close(); resolve([ev, name]); }
  });
  setTimeout(() => fs.writeFileSync(join(sub, "b.txt"), "hello"), 30);
});
console.log("rec_watch", recEvent.join(":"));

// fs.watch encoding: buffer
const bufEvent = await new Promise((resolve) => {
  const w = fs.watch(file, { encoding: "buffer" });
  w.on("change", (ev, name) => { w.close(); resolve([ev, Buffer.isBuffer(name), name.toString("utf8")]); });
  setTimeout(() => fs.writeFileSync(file, "again"), 30);
});
console.log("buf_watch", bufEvent.join(":"));

// fs.watchFile & unwatchFile
const statEvent = await new Promise((resolve) => {
  const target = join(dir, "stat.txt");
  const sw = fs.watchFile(target, { interval: 20 }, (curr, prev) => {
    if (prev.ino === 0 && curr.ino === 0) {
      fs.writeFileSync(target, "created");
    } else if (curr.ino > 0 && prev.ino === 0) {
      sw.once("stop", () => resolve([prev.ino === 0, curr.ino > 0]));
      fs.unwatchFile(target);
      sw.stop();
    }
  });
});
console.log("watch_file", statEvent.join(":"));

// fs.promises.watch with break & abort
const pIter = pwatch(file);
setTimeout(() => fs.writeFileSync(file, "promises"), 30);
for await (const ev of pIter) {
  console.log("pwatch", ev.eventType, ev.filename);
  break;
}
const ac = new AbortController();
setTimeout(() => ac.abort(), 20);
try {
  for await (const _ of pwatch(file, { signal: ac.signal })) {
    console.log("unexpected");
  }
} catch (e) {
  console.log("pwatch_abort", e.name);
}

fs.rmSync(dir, { recursive: true, force: true });
