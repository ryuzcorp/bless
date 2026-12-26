const out = [];

// 1. Inherited data, method, getter, shadowing, delete, and live value update.
class A { m() { return "A:" + this.v; } get g() { return this.v * 2; } }
class B extends A { constructor(v) { super(); this.v = v; } }
class C extends B {}
const c = new C(3);
const readM = (o) => o.m();
const readG = (o) => o.g;
out.push(readM(c), readM(c), readG(c), readG(c));

B.prototype.m = function() { return "B:" + this.v; };
out.push(readM(c), readM(c));

c.m = function() { return "own:" + this.v; };
out.push(readM(c), readM(c));

delete c.m;
out.push(readM(c), readM(c));

Object.defineProperty(A.prototype, "g", {
  get() { return this.v * 10; },
  configurable: true,
});
out.push(readG(c), readG(c));

// 2. Prototype replacement on receiver and intermediate prototype.
const p1 = { x: 1 };
const p2 = { x: 2 };
const r = Object.create(p1);
r.a = 0;
const getX = (o) => o.x;
out.push(getX(r), getX(r));
Object.setPrototypeOf(r, p2);
out.push(getX(r), getX(r));
const mid = Object.create(p1);
const leaf = Object.create(mid);
out.push(getX(leaf), getX(leaf));
Object.setPrototypeOf(mid, p2);
out.push(getX(leaf), getX(leaf));

// 3. IC_ADD invalidated by setter, read-only prop, and preventExtensions/freeze/seal.
const base = {};
const addK = (o, v) => { o.k = v; return o.k; };
const o1 = Object.create(base);
const o2 = Object.create(base);
out.push(addK(o1, 5), addK(o2, 6));

let trapped = 0;
Object.defineProperty(base, "k", {
  set(v) { trapped = v; },
  get() { return trapped + 100; },
  configurable: true,
});
const o3 = Object.create(base);
out.push(addK(o3, 7), trapped, Object.prototype.hasOwnProperty.call(o3, "k"));

const baseRo = { k: 99 };
Object.defineProperty(baseRo, "k", { writable: false });
const o4 = Object.create(baseRo);
const o5 = Object.create(baseRo);
try { addK(o4, 1); out.push("ERR"); } catch (e) { out.push("RO"); }
try { addK(o5, 2); out.push("ERR"); } catch (e) { out.push("RO"); }

const frozen = { f: 1 };
const setF = (o, v) => { o.f = v; return o.f; };
out.push(setF(frozen, 2));
Object.freeze(frozen);
try { setF(frozen, 3); out.push("ERR"); } catch (e) { out.push("FRZ", frozen.f); }

const ne = {};
const addN = (o, v) => { o.n = v; return o.n; };
out.push(addN({}, 1));
Object.preventExtensions(ne);
try { addN(ne, 2); out.push("ERR"); } catch (e) { out.push("NE"); }

// 4. OP_NEW cache invalidation and growing property count.
class Box {
  constructor(extra) {
    this.a = 1;
    this.b = 2;
    if (extra) this.c = 3;
  }
}
const makeBox = (extra) => new Box(extra);
const b1 = makeBox(false);
const b2 = makeBox(true);
out.push(b1.a + b1.b, b2.a + b2.b + b2.c, b1 instanceof Box, b2 instanceof Box);
const altProto = { tag: "alt" };
Object.setPrototypeOf(Box.prototype, altProto);
const b3 = makeBox(false);
out.push(b3.tag, Object.getPrototypeOf(Object.getPrototypeOf(b3)) === altProto);
function FnBox() { this.a = 1; }
const makeFn = () => new FnBox();
const f1 = makeFn();
FnBox.prototype = altProto;
const f2 = makeFn();
out.push(f1.tag, f2.tag, Object.getPrototypeOf(f2) === altProto);

// 5. Constant literal fusion edge cases.
for (let i = 0; i < 3; i++) {
  const dup = { a: 1, a: 2, b: i };
  const pr = { __proto__: p2, a: 1 };
  const lit = { a: 1, b: "s", c: null, d: true };
  out.push(dup.a, dup.b, pr.x, lit.a + lit.b + lit.c + lit.d);
}

// 6. Arrays & typed arrays keep virtual properties alongside inherited methods.
const arr = [10, 20];
const getLen = (x) => x.length;
const getPush = (x) => x.push;
out.push(getLen(arr), typeof getPush(arr));
const u8 = new Uint8Array(4);
out.push(getLen(u8), u8.byteLength);

// 7. Polymorphic read/write and objects past the 12-property shape limit.
const poly = [
  { x: 1, y: 2 },
  { y: 2, x: 10 },
  Object.defineProperty({}, "x", { get() { return 42; } }),
  { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10, k: 11, l: 12, m: 13, x: 99 },
];
const readX = (o) => o.x;
out.push(poly.map(readX).join(","));

console.log(out.join("|"));
