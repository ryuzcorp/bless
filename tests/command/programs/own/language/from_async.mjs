// `Array.fromAsync` over what takes its time, and what it closes when something goes wrong.
const later = (value) => new Promise((resolve) => setTimeout(resolve, 1, value));
let n = 0;
const stream = new ReadableStream({ async pull(c) { await later(); if (n++ > 2) c.close(); else c.enqueue(n); } });
console.log(await Array.fromAsync(stream));
const counter = (log) => ({
  i: 0,
  [Symbol.asyncIterator]() { return this; },
  next() { return later({ done: this.i > 3, value: this.i++ }); },
  async return() { await later(); log.push("closed"); return {}; },
});
const log = [];
console.log(await Array.fromAsync(counter(log), async (x) => (await later(x)) * 2), log);
await Array.fromAsync(counter(log), (x) => { if (x === 2) throw new Error("no"); }).catch((e) => log.push(e.message));
console.log(log);
console.log(await Array.fromAsync({ length: 2, 0: later("a"), 1: "b" }));
