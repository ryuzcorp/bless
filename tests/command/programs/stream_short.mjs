// A stream whose buffer holds less than the stream believes, after the program took something out.
import { Readable } from "node:stream";
const text = (chunk) => (chunk === null ? null : String(chunk));
const one = new Readable({ read() {} });
one.push("abc");
one._readableState.length = 9;
console.log(text(one.read(9)));
const objects = new Readable({ objectMode: true, read() {} });
objects.push({ a: 1 });
objects.readableBuffer.length = 0;
console.log(objects.read() ?? "nothing");
