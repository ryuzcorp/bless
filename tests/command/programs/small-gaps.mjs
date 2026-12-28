// The smaller Node 24 gaps: TLSA errors, header validators, partial equality, handled promises.
import dns from "node:dns";
import http from "node:http";
import util from "node:util";

console.log("name:", http.isValidHeaderName("Content-Type"), http.isValidHeaderName("bad name"), http.isValidHeaderName(""), http.isValidHeaderName("x:y"));
console.log("value:", http.isValidHeaderValue("ok"), http.isValidHeaderValue("a\0b"), http.isValidHeaderValue("a\nb"), http.isValidHeaderValue("é"), http.isValidHeaderValue(123));
console.log("partial:", util.isPartialDeepStrictEqual({ a: 1, b: 2 }, { a: 1 }), util.isPartialDeepStrictEqual({ a: 1 }, { a: 1, b: 2 }));
const p = Promise.reject(new Error("quiet"));
util.markPromiseAsHandled(p);
p.catch(() => {});
try { util.markPromiseAsHandled(5); } catch (e) { console.log("mark:", e.code); }
await new Promise((ok) => dns.resolveTlsa("..no..", (err) => { console.log("tlsa:", err.code); ok(); }));
await dns.promises.resolveTlsa("..no..").then(() => console.log("tlsa-p: ok"), (err) => console.log("tlsa-p:", err.code));
