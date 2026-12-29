// Wide objects (more than 20 properties) through the inline cache: reads, writes,
// prototype changes after caching, deletes, accessor redefinitions, shadowing,
// frozen objects and proxies in the chain.
const out = [];
const show = (name, run) => {
  try { out.push(`${name}=${JSON.stringify(run())}`); }
  catch (e) { out.push(`${name} throws ${e?.constructor?.name}: ${e?.message}`); }
};

const wide = (base) => {
  const o = {};
  for (let i = 0; i < 30; i++) o["f" + i] = base + i;
  return o;
};

// One site, one wide layout: warms the entry, then mutates.
const read = (o) => o.f29;
const a = wide(0);
let s = 0;
for (let i = 0; i < 50; i++) s += read(a);
show("warm-sum", () => s);
a.f29 = 1000;
show("write", () => read(a));
delete a.f0;
show("delete-first", () => [a.f29, a.f1, "f0" in a]);
a.f0 = -1;
show("readd", () => [a.f0, a.f29]);
Object.defineProperty(a, "f29", { get() { return 42; }, configurable: true });
show("as-getter", () => read(a));
Object.defineProperty(a, "f29", { value: 7, writable: true, enumerable: true, configurable: true });
show("back-to-data", () => read(a));
Object.freeze(a);
show("frozen-read", () => read(a));
show("frozen-write", () => { "use strict"; a.f5 = 9; return a.f5; });

// Prototype with 30 methods: a method read must hit a cache.
const proto = {};
for (let i = 0; i < 30; i++) proto["m" + i] = function () { return this.x + i; };
const inst = { x: 10 };
Object.setPrototypeOf(inst, proto);
const call = (o) => o.m17();
let t = 0;
for (let i = 0; i < 50; i++) t += call(inst);
show("method-sum", () => t);
proto.m17 = function () { return this.x + 100; };
show("proto-changed", () => call(inst));
inst.m17 = function () { return -1; };
show("shadowed", () => call(inst));
delete inst.m17;
show("unshadowed", () => call(inst));

// Wide receiver calling an inherited method.
const wrecv = wide(1000);
wrecv.x = 0;
Object.setPrototypeOf(wrecv, proto);
const wcall = (o) => o.m3();
let u = 0;
for (let i = 0; i < 50; i++) u += wcall(wrecv);
show("wide-method-sum", () => u);
Object.defineProperty(proto, "m3", { get() { return () => 31337; }, configurable: true });
show("holder-getter", () => wcall(wrecv));
delete proto.m3;
show("holder-deleted", () => wcall(wrecv));

// Proxy in the chain is never cached: hits the trap every time.
let trapCount = 0;
const handler = { get(t, k, r) { trapCount++; return Reflect.get(t, k, r); } };
const pw = wide(5);
const proxied = new Proxy(pw, handler);
const pread = (o) => o.f7;
pread(proxied); pread(proxied);
show("proxy-traps", () => trapCount);

// One getter site seeing several receiver layouts and two prototypes.
const gA = { get v() { return this._v + 1; } };
const gB = { get v() { return this._v + 2; } };
const mkG = (proto, v, extra) => { const o = { _v: v }; for (let k = 0; k < extra; k++) o["x" + k] = k; Object.setPrototypeOf(o, proto); return o; };
const getters = [];
for (let s = 0; s < 5; s++) getters.push(mkG(s % 2 === 0 ? gA : gB, s * 10, s));
const gread = (o) => o.v;
let g = 0;
for (let i = 0; i < 50; i++) for (const o of getters) g += gread(o);
show("poly-getter-sum", () => g);
Object.defineProperty(gA, "v", { value: 1000, configurable: true });
show("poly-proto-changed", () => [gread(getters[0]), gread(getters[1]), gread(getters[4])]);
delete gA.v;
show("poly-proto-deleted", () => [gread(getters[0]), gread(getters[2])]);

// A dictionary with deletes keeps working through churn.
const d = wide(0);
for (let i = 0; i < 10; i++) { delete d["f" + i]; d["f" + i] = i * 100; }
const dread = (o) => o.f9 + o.f29;
show("dict", () => dread(d));

// Two wide layouts at one site.
const w1 = wide(0), w2 = wide(10000);
delete w2.f15;
const both = (o) => o.f16;
let b = 0;
for (let i = 0; i < 50; i++) { b += both(w1); b += both(w2); }
show("two-wide", () => b);

console.log(out.join("\n"));
