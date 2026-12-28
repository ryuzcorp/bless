// The web platform gaps: performance classes, navigator, crypto, tee, URLPattern, uuid v7.
import { performance as ph, Performance, PerformanceResourceTiming } from "node:perf_hooks";
import crypto from "node:crypto";
import { ReadableStreamTee, ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController, ReadableStreamDefaultController, TransformStreamDefaultController, WritableStreamDefaultController } from "node:stream/web";
import { URLPattern } from "node:url";

console.log("perf:", typeof Performance, ph instanceof Performance, typeof PerformanceResourceTiming);
for (const make of [() => new Performance(), () => new PerformanceResourceTiming()]) {
  try { make(); console.log("ctor-ok"); } catch (e) { console.log("ctor:", e.constructor.name); }
}
console.log("prt:", Object.getOwnPropertyNames(PerformanceResourceTiming.prototype).join(","));
console.log("nav:", navigator.userAgent.startsWith("Node.js/"), typeof navigator.platform, navigator.language, JSON.stringify(navigator.languages), navigator.hardwareConcurrency >= 1, navigator.languages === navigator.languages, navigator instanceof Navigator);
console.log("crypto:", globalThis.crypto instanceof Crypto);
console.log("uuid:", /^[0-9a-f-]{36}$/.test(crypto.randomUUID()), crypto.randomUUIDv7()[14] === "7", "var:" + (parseInt(crypto.randomUUIDv7()[19], 16) >> 2));
const rs = new ReadableStream({ start(c) { c.enqueue(1); c.enqueue(2); c.close(); } });
const [a, b] = ReadableStreamTee(rs);
const ra = [], rb = [];
for await (const x of a) ra.push(x);
for await (const x of b) rb.push(x);
console.log("tee:", JSON.stringify(ra), JSON.stringify(rb), typeof ReadableStreamTee);
console.log("web:", [ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController, ReadableStreamDefaultController, TransformStreamDefaultController, WritableStreamDefaultController].every((c) => typeof c === "function"));
try { ReadableStreamTee(5); console.log("tee-ok"); } catch (e) { console.log("tee-err:", e.code); }
const pattern = new URLPattern({ pathname: "/users/:id" });
console.log("pattern:", pattern.test("https://x.com/users/5"), pattern.test("https://x.com/other"), JSON.stringify(pattern.exec("https://x.com/users/5").pathname.groups));

import { subtle, webcrypto } from "node:crypto";
console.log(webcrypto === crypto, subtle === crypto.subtle, typeof subtle.digest);
