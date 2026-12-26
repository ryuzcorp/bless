// Who is `this` in a getter, and which setters run: proxies, Reflect, frozen objects, primitives.
const log = [];
const attempt = (run) => { try { log.push(String(run())); } catch (error) { log.push(error.name); } };
class Point { x = 1; get double() { return this.x * 2; } set size(value) { this.last = value; } }
const seen = new Proxy(new Point, { get: (target, key, receiver) => key === "x" ? 21 : Reflect.get(target, key, receiver) });
attempt(() => seen.double);
attempt(() => Reflect.get({ get me() { return this.name; } }, "me", { name: "receiver" }));
attempt(() => { const proxy = new Proxy({ get me() { return this; } }, {}); return proxy.me === proxy; });
attempt(() => new Proxy(new Map, {}).size);
attempt(() => Object.create(new Uint8Array(3)).length);
class Counter { #count = 0; constructor() { Object.freeze(this); } get count() { return this.#count; } set count(value) { this.#count = value; } }
attempt(() => { const counter = new Counter; counter.count = 5; counter.count++; return counter.count; });
attempt(() => { const list = Object.freeze(new (class extends Array { set label(value) { log.push(value); } })); list.label = "ran"; return list.length; });
attempt(() => { Object.freeze({ a: 1 }).a = 2; });
attempt(() => { Object.freeze({}).b = 2; });
attempt(() => { new Proxy(Object.preventExtensions({}), {}).__proto__ = null; });
attempt(() => Reflect.setPrototypeOf(Object.prototype, {}));
attempt(() => delete "text".size);
attempt(() => delete "text"[1]);
attempt(() => typeof Object.assign("text", { a: 1 }));
console.log(log.join("\n"));
