// async/await, promises, microtasks, and WHATWG streams.
const enc = new TextEncoder();
const dec = new TextDecoder();

async function computeBatch(seed) {
  const jobs = [];
  for (let i = 0; i < 40; i++) {
    jobs.push(Promise.resolve(seed + i).then((n) => n * 3 + 1));
  }
  const vals = await Promise.all(jobs);
  let sum = 0;
  for (const v of vals) sum += v;
  return sum;
}

async function runStream(count) {
  const source = new ReadableStream({
    start(controller) {
      for (let i = 0; i < count; i++) {
        controller.enqueue(enc.encode(`chunk-${i}:${(i * 13) % 97}\n`));
      }
      controller.close();
    },
  });

  const upper = new TransformStream({
    transform(chunk, controller) {
      const text = dec.decode(chunk).toUpperCase();
      controller.enqueue(enc.encode(text));
    },
  });

  const reader = source.pipeThrough(upper).getReader();
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
  }
  return total;
}

async function runWritable(count) {
  let received = 0;
  const sink = new WritableStream({
    write(chunk) {
      received += chunk.byteLength;
    },
  });
  const writer = sink.getWriter();
  for (let i = 0; i < count; i++) {
    await writer.write(new Uint8Array([i & 255, (i >> 8) & 255, 42, 7]));
  }
  await writer.close();
  return received;
}

let total = 0;
for (let i = 0; i < 600; i++) {
  total += await computeBatch(i);
}
for (let i = 0; i < 150; i++) {
  total += await runStream(60);
  total += await runWritable(40);
}
try {
  await Promise.reject(new Error("expected"));
} catch {
  total += 1;
}
if (total === 0) throw new Error("unexpected result");
