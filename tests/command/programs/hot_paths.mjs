// Exercises hot element, call, upvalue, array, string, and Math fast paths plus invalidation.
const a = [1, 2, 3, 4];
let sum = 0;
for (let i = 0; i < 200; i++) {
    a[i & 3] = i;
    sum += a[i & 3];
}
console.log("elem", sum, a.join(","));

// Array push/pop + prototype IC invalidation
const origPush = Array.prototype.push;
const pushOne = (arr, v) => arr.push(v);
const q = [];
for (let i = 0; i < 50; i++) { q.push(i); if (i & 1) q.pop(); }
const before = pushOne(q, 999);
Array.prototype.push = function(v) { return v + 10000; };
const after = pushOne(q, 7);
Array.prototype.push = origPush;
const restored = pushOne(q, 888);
console.log("pushpop", q.length, before, after, restored, q.pop());

// String charCodeAt (ASCII, grow-concat, UTF-16) + prototype IC invalidation
const s = "hello";
const g = "ab" + "cd" + "ef";
const u = "A\u{1F600}Z";
let cs = 0;
for (let i = 0; i < 100; i++) cs += s.charCodeAt(i % 5);
const origCC = String.prototype.charCodeAt;
const cc = (t, i) => t.charCodeAt(i);
const c0 = cc(s, 0);
String.prototype.charCodeAt = () => 4242;
const c1 = cc(s, 0);
String.prototype.charCodeAt = origCC;
const c2 = cc(s, 0);
console.log("cc", cs, g.charCodeAt(5), u.charCodeAt(1), u.charCodeAt(2), c0, c1, c2);

// Closure variable inc/dec + 0-arg call cache + target swap
let x = 0;
const inc = () => { x++; };
const dec = () => { x--; };
for (let i = 0; i < 200; i++) inc();
for (let i = 0; i < 50; i++) dec();
let fn = () => 1;
let fs = 0;
for (let i = 0; i < 50; i++) fs += fn();
fn = () => 2;
for (let i = 0; i < 50; i++) fs += fn();
console.log("closure", x, fs);

// Math direct path
let ms = 0;
for (let i = 0; i < 50; i++) ms += Math.floor(i * 0.5) + Math.min(i, 20) + Math.max(i, 25);
console.log("math", ms, Object.is(Math.round(-0.5), -0), Math.imul(0xffffffff, 3));
