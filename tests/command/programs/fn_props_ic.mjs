// Virtual native length/name, materialization on mutation, and IC isolation with class statics.
const f = Array.prototype.map;
const show = (fn) => [
  fn.name,
  fn.length,
  Object.hasOwn(fn, "name"),
  Object.hasOwn(fn, "length"),
  "name" in fn,
  "length" in fn,
  Object.keys(fn),
  Reflect.ownKeys(fn),
  Object.getOwnPropertyDescriptor(fn, "name"),
  Object.getOwnPropertyDescriptor(fn, "length"),
  { ...fn },
];
console.log(JSON.stringify(show(f)));

function readName(x) { return x.name; }
function readLen(x) { return x.length; }
function readTag(x) { return x.tag; }
Function.prototype.tag = "fp-tag";
console.log(JSON.stringify([readName(Math.sin), readName(Math.cos), readLen(Math.sin), readLen(Math.atan2), readTag(Math.sin), readTag(Math.cos)]));

Object.defineProperty(Math.sin, "name", { value: "customSin", configurable: true });
Object.defineProperty(Math.cos, "tag", { value: "ownCos", configurable: true });
console.log(JSON.stringify([readName(Math.sin), readName(Math.cos), readTag(Math.sin), readTag(Math.cos)]));
console.log(JSON.stringify(Reflect.ownKeys(Math.sin)));

delete Math.sin.length;
Math.sin.extra = 99;
console.log(JSON.stringify(Reflect.ownKeys(Math.sin)));
console.log(JSON.stringify([Object.hasOwn(Math.sin, "length"), readLen(Math.sin)]));

delete Function.prototype.tag;
console.log(JSON.stringify([readTag(Math.sin), readTag(Math.cos), readName(Math.tan)]));

class Base {
  static s() { return "base:" + this.name; }
  static v = 1;
}
class Sub extends Base {
  static s() { return "sub:" + super.s(); }
}
console.log(JSON.stringify([Sub.name, Sub.length, Sub.s(), Sub.v]));
Object.defineProperty(Base, "name", { value: "RenamedBase", configurable: true });
console.log(JSON.stringify([Base.name, Sub.name, Sub.s()]));
delete Base.name;
console.log(JSON.stringify([Object.hasOwn(Base, "name"), Base.name, Sub.name]));
Object.defineProperty(Base, "v", { value: 2, configurable: true, enumerable: true, writable: false });
console.log(JSON.stringify([Base.v, Sub.v]));
console.log(JSON.stringify([Object.isFrozen(Math.abs), Object.isSealed(Math.abs)]));
Object.freeze(Math.abs);
console.log(JSON.stringify([Object.isFrozen(Math.abs), Object.isSealed(Math.abs), Object.getOwnPropertyDescriptor(Math.abs, "name").configurable]));

// Inheriting virtual name/length from a native function prototype.
const child = Object.create(Math.round);
console.log(JSON.stringify([child.name, child.length]));
let threw = false;
try { child.name = "x"; } catch { threw = true; }
Object.defineProperty(Math.round, "name", { value: "myRound", configurable: true });
console.log(JSON.stringify([threw, child.name, child.length]));
