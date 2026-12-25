// What `structuredClone` and message ports make of every kind of value.
import { inspect } from "node:util";
const show = (name, run) => {
  try { console.log(name, inspect(run(), { depth: 9 })); } catch (e) { console.log(name, "throws", e?.name, "|", e?.message, "|", e?.code); }
};
const both = (name, value) => show(name, () => structuredClone(value));

both("numbers", [0, -0, 1.5, NaN, Infinity, 10n, true, null, undefined, "ä\ud800"]);
both("holes", [1, , 3, , ,]);
both("named array", Object.assign([1, 2], { extra: { a: 1 } }));
both("sparse", Object.assign([], { 70000: 1 }).length);
const ring = { list: [] };
ring.self = ring;
ring.list.push(ring, ring.list);
both("ring", ring);
const twice = { x: 1 };
show("same", () => { const { a, b } = structuredClone({ a: twice, b: twice }); return a === b && a !== twice; });
both("map", new Map([[{ k: 1 }, new Set([1, "2"])], [NaN, -0]]));
both("date", [new Date(0), new Date(NaN)]);
show("regexp", () => { const from = /a(b)/giu; from.lastIndex = 3; const to = structuredClone(from); return [to, to.lastIndex]; });
both("boxed", [new Number(1), new String("x"), new Boolean(false), Object(5n)]);
class Own { #hidden = 1; shown = 2; get got() { return 3; } }
both("class", new Own());
both("getter", { get x() { return 5; } });
both("no prototype", Object.assign(Object.create(null), { a: 1 }));
show("proto key", () => Object.getOwnPropertyNames(structuredClone(JSON.parse('{"__proto__":1,"b":2}'))));
both("symbol key", { [Symbol("no")]: 1, yes: 2 });
show("arguments", () => (function () { return structuredClone(arguments); })(1, 2));

const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
show("views", () => {
  const [a, b, c, buffer] = structuredClone([bytes.subarray(2, 4), new Uint16Array(bytes.buffer, 2, 2), new DataView(bytes.buffer, 1, 3), bytes.buffer]);
  return [a, b, c, a.buffer === buffer, b.buffer === buffer, a.byteOffset, buffer !== bytes.buffer];
});
show("resizable", () => { const b = structuredClone(new ArrayBuffer(2, { maxByteLength: 8 })); return [b.resizable, b.maxByteLength, b.byteLength]; });
show("tracking", () => { const view = structuredClone(new Uint8Array(new ArrayBuffer(2, { maxByteLength: 8 }))); view.buffer.resize(6); return view.length; });

show("errors", () => {
  const made = structuredClone([new RangeError("a", { cause: { why: 1 } }), Object.assign(new Error("b"), { name: "Mine", extra: 1 }), new AggregateError([1], "c")]);
  return made.map((e) => [e.name, e.message, e instanceof Error, e.constructor.name, e.cause, e.extra, e.errors, typeof e.stack]);
});
show("error without message", () => Object.hasOwn(structuredClone(new Error()), "message"));
show("dom exception", () => { const e = structuredClone(new DOMException("m", "AbortError")); return [e.name, e.message, e.code, e instanceof DOMException]; });
show("blob", () => { const blob = structuredClone(new Blob(["abc"], { type: "text/x" })); return [blob.size, blob.type]; });

both("function", () => 1);
both("symbol", Symbol("s"));
both("inner function", { deep: [{ run() {} }] });
both("weak", new WeakMap());
both("promise", Promise.resolve());
both("proxy", new Proxy({}, {}));
both("throwing getter", { get x() { throw new RangeError("mine"); } });

show("transfer", () => { const b = new ArrayBuffer(3), to = structuredClone(b, { transfer: [b] }); return [b.detached, b.byteLength, to.byteLength]; });
show("transfer within", () => {
  const view = new Uint8Array([1, 2, 3]), to = structuredClone({ view, also: view.buffer }, { transfer: [view.buffer] });
  return [view.length, to.view, to.view.buffer === to.also];
});
show("transfer twice", () => { const b = new ArrayBuffer(3); return structuredClone(1, { transfer: [b, b] }); });
show("transfer an object", () => structuredClone(1, { transfer: [{}] }));
show("detached", () => { const b = new ArrayBuffer(3); b.transfer(); return structuredClone(b); });
show("nothing is lost by a failure", () => { const b = new ArrayBuffer(3); try { structuredClone([b, () => {}], { transfer: [b] }); } catch {} return b.byteLength; });

show("deep", () => { let at = 0; for (let i = 0; i < 900; i++) at = [at]; let to = structuredClone(at), n = 0; while (Array.isArray(to)) { to = to[0]; n++; } return n; });

const { port1, port2 } = new MessageChannel();
const seen = [];
port2.onmessage = ({ data, ports }) => {
  seen.push(data);
  if (ports.length > 0) ports[0].postMessage("through a port that was handed over");
  if (data === "last") { console.log("messages", inspect(seen, { depth: 9 })); port1.close(); }
};
port1.postMessage({ a: [1, new Date(5)] });
const other = new MessageChannel();
other.port1.onmessage = ({ data }) => { console.log(data); other.port1.close(); port1.postMessage("last"); };
port1.postMessage({ port: 1 }, [other.port2]);
show("a port cannot hand over itself", () => port1.postMessage(1, [port1]));
show("tags", () => [String(port1), String(new MessageChannel()), port1 instanceof EventTarget, typeof port1.onmessage]);
console.log("before the messages");
