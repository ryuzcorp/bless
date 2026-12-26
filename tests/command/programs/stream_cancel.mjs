// What `cancel` of a transformer throws is what both sides fail with.
const failure = new Error("not now");
const { readable, writable } = new TransformStream({ cancel() { throw failure; } });
const writer = writable.getWriter();
console.log(await readable.cancel("reason").catch((e) => e === failure), await writer.closed.catch((e) => e === failure));
const other = new TransformStream({ cancel() { throw failure; } });
console.log(await other.writable.abort("reason").catch((e) => e === failure), await other.readable.getReader().closed.catch((e) => e === failure));
