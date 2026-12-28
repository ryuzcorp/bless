// A call written `eval(...)` sees the names around it: reading and writing them
// reads and writes the caller's bindings. Anything else stays an indirect eval.
var sys = 5; let q = 6;
function f() { return new Proxy({}, { get(_t, p) { return eval(p); } }); }
console.log("proxy:", f().sys, f().q);
console.log("assign:", eval("sys = 50"), sys);
console.log("indirect:", (0, eval)("typeof sys"), (function (e) { return e("typeof sys"); })(eval), eval("typeof sys"));
function sloppyVar() { eval("var hv = 7"); return [hv, typeof hv]; }
console.log("sloppy var:", sloppyVar().join(","));
function sloppyFunc() { eval("function gf() { return 8; }"); return [typeof gf, gf()]; }
console.log("sloppy func:", sloppyFunc().join(","));
function strictVar() { "use strict"; eval("var sv = 1"); return typeof sv; }
console.log("strict var:", strictVar());
function hoisted() { return [eval("hd"), typeof eval("hd")]; function hd() { return 9; } }
console.log("hoisted func:", hoisted().join(","));
function reassigned() { function ra() { return 1; } ra = 10; return [ra, eval("ra")]; }
console.log("reassigned func:", reassigned().join(","));
const o = { n: 11, m() { return eval("this.n"); } };
console.log("method this:", o.m());
const oa = { n: 12, m() { const a = () => eval("this.n"); return a(); } };
console.log("arrow this:", oa.m());
function C(v) { this.v = v; }
C.prototype.get = function () { return eval("this.v"); };
console.log("field this:", new C(13).get());
class K { #x = 14; get() { return eval("this.#x"); } has() { return eval("#x in this"); } }
const k = new K();
console.log("private:", k.get(), k.has());
function NC(v) { return [eval("new.target === NC"), eval("typeof new.target")]; }
console.log("new.target:", new NC(1)[0], new NC(1)[1], NC(2)[0], NC(2)[1]);
function am(a, b) { return [eval("arguments.length"), eval("arguments[0]")]; }
console.log("arguments:", am(15, 16).join(","));
function nested() { let z = 17; return eval("eval('z + 1')"); }
console.log("nested:", nested());
function maker() { let v = 18; return eval("() => v * 2"); }
console.log("closure:", maker()());
const fns = [];
for (let i = 0; i < 3; i++) fns.push(eval("() => i"));
console.log("loop:", fns.map((g) => g()).join(","));
function* gen() { let y = 19; yield eval("y"); yield eval("y + 1"); }
console.log("generator:", [...gen()].join(","));
(async () => { let z = 21; console.log("async:", await eval("z")); })();
try { eval("throw new Error('boom')"); } catch (e) { console.log("thrown:", e.constructor.name, e.message); }
try { eval("}"); } catch (e) { console.log("syntax:", e.constructor.name); }
try { eval("return 1"); } catch (e) { console.log("return:", e.constructor.name); }
console.log("empty:", eval(), eval(""), eval(42), eval("  q  "));
try { eval(...["sys"]); } catch (e) { console.log("spread indirect:", e.constructor.name); }
