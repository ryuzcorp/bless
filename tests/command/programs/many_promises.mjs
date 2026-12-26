// Nothing but memory bounds how many promises may be open.
const all = await Promise.all(Array.from({ length: 50000 }, (_, i) => new Promise((done) => setTimeout(done, 1, i))));
console.log(all.length, all[49999]);
import { Readable } from "node:stream";
let sum = 0;
await Promise.all([1, 2, 3].map(async () => {
  let left = 20000;
  for await (const piece of new Readable({ read() { this.push(left-- > 0 ? Buffer.alloc(10) : null); } })) sum += piece.length;
}));
console.log(sum);
