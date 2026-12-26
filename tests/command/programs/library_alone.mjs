import assert from "node:assert";
import { Buffer } from "node:buffer";
import crypto from "node:crypto";
import { getEventListeners } from "node:events";
import fs from "node:fs";
import os from "node:os";
import { finished } from "node:stream";
import { finished as finishedAsync } from "node:stream/promises";
import util, { MIMEParams } from "node:util";

// 1a: Buffer.alloc honors encoding
console.log("alloc-hex", Buffer.alloc(13, "64656e6f", "hex").toString());
console.log("alloc-b64", Buffer.alloc(11, "aGVsbG8gd29ybGQ=", "base64").toString());

// 1c: structuredClone SAB transfer + MessageEvent.ports frozen + postMessage(undefined) -> null
const sab = new SharedArrayBuffer(16);
try { structuredClone(sab, { transfer: [sab] }); console.log("sab", "OK"); } catch (e) { console.log("sab", e.name); }
const me = new MessageEvent("message");
console.log("me-ports", me.ports.length, Object.isFrozen(me.ports));
const mc = new MessageChannel();
const msg1 = await new Promise(r => { mc.port2.onmessage = r; mc.port1.postMessage("a"); });
const msg2 = await new Promise(r => { mc.port2.onmessage = r; mc.port1.postMessage(undefined); });
console.log("mc-msg", msg1.data, msg1.ports.length, Object.isFrozen(msg1.ports), msg2.data);
mc.port1.close(); mc.port2.close();

// 1d: util.getSystemErrorName / getSystemErrorMessage
console.log("sys-name", util.getSystemErrorName(-98), util.getSystemErrorName(-424242));
console.log("sys-msg", util.getSystemErrorMessage(-98), util.getSystemErrorMessage(-424242));
for (const bad of [0, 2, -1.5, NaN, "x"]) {
  try { util.getSystemErrorName(bad); console.log("bad-name", "OK"); } catch (e) { console.log("bad-name", e.name, e.code); }
  try { util.getSystemErrorMessage(bad); console.log("bad-msg", "OK"); } catch (e) { console.log("bad-msg", e.name, e.code); }
}

// 1f: finished() with web streams
const rs1 = new ReadableStream({ start(c) { c.enqueue("a"); c.close(); } });
const p1 = finishedAsync(rs1);
for await (const _ of rs1) {}
await p1;
const rs2 = new ReadableStream({ start(c) { c.error(new Error("rfail")); } });
let rerr = "";
try { await finishedAsync(rs2); } catch (e) { rerr = e.message; }
const ws1 = new WritableStream({ write() {}, close() {} });
const p2 = finishedAsync(ws1);
const w1 = ws1.getWriter(); await w1.write("x"); await w1.close();
await p2;
const ws2 = new WritableStream({ write() { throw new Error("wfail"); } });
const p3 = finishedAsync(ws2);
const w2 = ws2.getWriter(); w2.write("x").catch(() => {});
let werr = "";
try { await p3; } catch (e) { werr = e.message; }
let removed = 0;
const sig = { aborted: false, reason: undefined, addEventListener() {}, removeEventListener() { removed++; } };
let ctl;
const rs3 = new ReadableStream({ start(c) { ctl = c; } });
const cleanup = finished(rs3, { signal: sig }, () => {});
cleanup(); cleanup(); ctl.close();
console.log("finished-web", "ok", rerr, werr, removed);

// Extra fixes from Deno survey
const et = new EventTarget();
const ev = new Event("x");
let insideLen = -1;
let reentrant = "";
et.addEventListener("x", e => {
  insideLen = e.composedPath().length;
  try { et.dispatchEvent(e); } catch (err) { reentrant = err.name + ":" + err.code; }
});
et.dispatchEvent(ev);
console.log("event-dispatch", insideLen, ev.composedPath().length, reentrant);
try { crypto.getRandomValues(new Float32Array(2)); console.log("grv-f32", "OK"); } catch (e) { console.log("grv-f32", e.name); }
try { crypto.getRandomValues(new DataView(new ArrayBuffer(4))); console.log("grv-dv", "OK"); } catch (e) { console.log("grv-dv", e.name); }
try { crypto.timingSafeEqual(Buffer.from("a"), Buffer.from("ab")); console.log("tse", "OK"); } catch (e) { console.log("tse", e.code); }
console.log("crypto-hash", typeof crypto.hash("sha256", "abc"), crypto.hash("sha256", "abc").slice(0, 8));

// 3a: Array.prototype[Symbol.iterator] on internal arrays
{
  const saved = Array.prototype[Symbol.iterator];
  Array.prototype[Symbol.iterator] = () => { throw new Error("iter!"); };
  console.log("arr-iter-fs", Array.isArray(fs.readdirSync(".")));
  console.log("arr-iter-os", os.cpus().length > 0, typeof os.networkInterfaces());
  console.log("arr-iter-et", getEventListeners(et, "x").length);
  Array.prototype[Symbol.iterator] = saved;
}

// 2: Prototype pollution immunity where Node holds
{
  const og = WeakMap.prototype.get, os = WeakMap.prototype.set;
  WeakMap.prototype.get = () => { throw new Error("wm.get!"); };
  WeakMap.prototype.set = () => { throw new Error("wm.set!"); };
  console.log("wm-hash", crypto.createHash("sha256").update("hi").digest("hex").slice(0, 8));
  WeakMap.prototype.get = og; WeakMap.prototype.set = os;
}
{
  const oe = Map.prototype.entries, ok = Map.prototype.keys, ov = Map.prototype.values;
  Map.prototype.entries = () => { throw new Error("m.entries!"); };
  Map.prototype.keys = () => { throw new Error("m.keys!"); };
  Map.prototype.values = () => { throw new Error("m.values!"); };
  const mp = new MIMEParams();
  mp.set("a", "1");
  console.log("mp-iter", [...mp.entries()].length, [...mp.keys()].length, [...mp.values()].length);
  Map.prototype.entries = oe; Map.prototype.keys = ok; Map.prototype.values = ov;
}
{
  const oe = RegExp.prototype.exec, oi = Object.prototype.isPrototypeOf;
  RegExp.prototype.exec = () => { throw new Error("re.exec!"); };
  Object.prototype.isPrototypeOf = () => { throw new Error("isProto!"); };
  assert.throws(() => { throw new Error("hello"); }, /hello/);
  let clsOk = false;
  try { assert.throws(() => { throw new Error("hello"); }, TypeError); } catch (e) { clsOk = e.name === "AssertionError"; }
  console.log("assert-proto", true, clsOk);
  RegExp.prototype.exec = oe; Object.prototype.isPrototypeOf = oi;
}
{
  const oset = Uint8Array.prototype.set;
  Uint8Array.prototype.set = () => { throw new Error("ta.set!"); };
  console.log("buf-from-ta", Buffer.from(new Uint8Array([1, 2, 3])).toString("hex"));
  Uint8Array.prototype.set = oset;
}
