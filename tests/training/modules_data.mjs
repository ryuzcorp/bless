// Module loading (static and dynamic), sorting, TypedArrays, DataView, and Buffer.
import { hashBytes, makeItems } from "./lib/helper.mjs";

const dyn = await import("./lib/helper.mjs");

let acc = 0;
for (let r = 0; r < 120; r++) {
  const items = makeItems(300);
  items.sort((a, b) => a.score - b.score || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  acc += items[0].idx + items[items.length - 1].score;
  const nums = Array.from({ length: 300 }, (_, i) => (i * 73 + r) % 251);
  nums.sort((a, b) => a - b);
  acc += nums[150];
}

const bytes = new Uint8Array(4096);
const view = new DataView(bytes.buffer);
const ints = new Int32Array(bytes.buffer);
const floats = new Float64Array(256);

for (let i = 0; i < ints.length; i++) ints[i] = (i * 1103515245 + 12345) | 0;
for (let i = 0; i < floats.length; i++) floats[i] = Math.sin(i * 0.1) * Math.cos(i * 0.03);
for (let i = 0; i < 64; i++) view.setUint32(i * 4, i * 19, true);

for (let i = 0; i < 250; i++) {
  acc ^= hashBytes(bytes);
  acc ^= dyn.hashBytes(bytes.subarray(i * 16, i * 16 + 1024));
}

const b1 = Buffer.from("durable-object-state:", "utf8");
const b2 = Buffer.from("0123456789abcdef", "hex");
const merged = Buffer.concat([b1, b2]);
if (merged.length === 0 || acc === 0) throw new Error("unexpected result");
