// The streams of the web, as Node has them.
const all = async (stream) => { const out = []; for await (const piece of stream) out.push(piece); return out; };
const written = async (pair, ...pieces) => { const writer = pair.writable.getWriter(); const read = all(pair.readable); for (const piece of pieces) await writer.write(piece); await writer.close(); return read; };
const show = async (name, run) => { try { console.log(name, await run()); } catch (error) { console.log(name, error.name, error.message); } };
await show("encoder", async () => (await written(new TextEncoderStream(), "a", "€", "b\ud83d", "\ude00c", "é", "\ud800")).map(String));
await show("decoder", async () => written(new TextDecoderStream(), new Uint8Array([97, 226, 130]), new Uint8Array([172, 98]), new Uint8Array([240])));
await show("gzip", async () => { const text = "one two three ".repeat(20000); const zipped = new Blob(await all(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")))); return [zipped.size < 4000, await new Response(zipped.stream().pipeThrough(new DecompressionStream("gzip"))).text() === text]; });
await show("transform", async () => all(ReadableStream.from([1, 2, 3]).pipeThrough(new TransformStream({ transform: (n, c) => { c.enqueue(n * 2); if (n === 2) c.terminate(); } }))));
await show("tee", async () => { const [a, b] = ReadableStream.from(["x", "y"]).tee(); return [await all(a), await all(b)]; });
await show("abort", async () => { const stop = new AbortController(); const going = new ReadableStream({ cancel: (why) => console.log("cancelled", why) }).pipeTo(new WritableStream({ abort: (why) => console.log("aborted", why) }), { signal: stop.signal }); await new Promise((done) => setTimeout(done)); stop.abort("enough"); await going.catch((why) => console.log("ends", why)); });
await show("byob", async () => { const reader = new Blob(["abcdef"]).stream().getReader({ mode: "byob" }); const { value } = await reader.read(new Uint8Array(4)); return [String(value), value.buffer.byteLength]; });
await show("error", async () => all(new ReadableStream({ pull(c) { c.error(new RangeError("gone")); } })));
