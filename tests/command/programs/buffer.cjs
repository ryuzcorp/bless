// The bytes of a buffer, against a slow and simple way of doing the same.
const assert = require("node:assert");
let seed = 7;
const random = (below) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % below;
const compare = (a, b) => {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return Math.sign(a.length - b.length);
};
for (let round = 0; round < 300; round++) {
  const size = [0, 1, 5, 63, 64, 65, 4095, 4096, 4097, 4200, 8192, 9000][random(12)];
  const a = Buffer.alloc(size, "ab"), b = Buffer.from(a.subarray(0, random(3) ? size : random(size + 1)));
  if (b.length && random(3)) b[random(2) ? b.length - 1 : random(b.length)] = random(256);
  assert.equal(Buffer.compare(a, b), compare(a, b));
  assert.equal(a.equals(b), compare(a, b) === 0);
  const bytes = Array.from({ length: random(40) }, () => random(random(2) ? 128 : 256)), text = String.fromCharCode(...bytes), c = Buffer.from(bytes);
  assert.equal(c.toString("latin1"), text);
  assert.deepEqual([...Buffer.from(text, "latin1")], bytes);
  const sought = c.subarray(random(40), random(40)), from = random(80) - 40;
  let first = -1;
  for (let i = from < 0 ? Math.max(from + c.length, 0) : from; first < 0 && i + sought.length <= c.length; i++) if (compare(c.subarray(i, i + sought.length), sought) === 0) first = i;
  if (sought.length) assert.equal(c.indexOf(sought, from), first);
}
console.log(Buffer.from("zz68656c6c6f"), Buffer.from("aGk_-=x", "base64"), Buffer.from("\ufeffa").toString().length, Buffer.from("héé").write("é€", 1));
try { assert.ok([1].length === 2); } catch (e) { console.log(e.message); }
// What a program that adds to all iterators looks for: once it was the prototype of all objects.
const all = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
console.log(all === Iterator.prototype, [].values(), new Map([[1, 2]]).entries(), "a".matchAll(/a/g));
const url = new URL("http://u:p@host:81/a/b?c=d#e");
url.searchParams.append("f", "g h");
console.log(url, require("node:url").parse("//some_path"));
try { new URL("nothing"); } catch (e) { console.log(e.code, e.input); }
