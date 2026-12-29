import t, { promises } from "node:timers"; import * as tp from "node:timers/promises"; import { promisify } from "node:util"; import { setTimeout as named } from "timers";
const log = (...a) => console.log(...a);
const st = (n, f) => { try { log(n, f()); } catch (e) { log(n, e.code, e.message); } };
log(Object.keys(t), named === setTimeout, setTimeout.length, setInterval.length, setImmediate.length, t.promises === tp.default, Object.keys(tp.default));
st("cb", () => setTimeout("x", 1)); st("cb2", () => setImmediate()); 
const a = setTimeout(() => {}, 10); log(typeof a, typeof +a, a.hasRef(), a.unref() === a, a.hasRef(), a.ref() === a, a._idleTimeout, a._destroyed, a._repeat); clearTimeout(+a); log(a._destroyed);
await promisify(setTimeout)(3, "v").then((v) => log("promisified", v)); await promisify(setImmediate)("i").then((v) => log("promisified", v));
await new Promise((r) => { const order = []; setTimeout(() => order.push("t1"), 1); setImmediate(() => order.push("i")); process.nextTick(() => order.push("tick")); Promise.resolve().then(() => order.push("p")); setTimeout(function (x, y) { order.push(x + y, this.constructor.name); log(order.filter((o) => o !== "i")); r(); }, 5, 1, 2); });
await new Promise((r) => { let n = 0; const i = setInterval(function () { if (++n === 3) { clearInterval(this); log("three"); r(); } }, 1); });
await new Promise((r) => { let n = 0; const x = setTimeout(() => { if (++n < 3) x.refresh(); else { log("refreshed", n); r(); } }, 1); });
for (const [n, f] of Object.entries({ delay: () => tp.setTimeout("x"), options: () => tp.setTimeout(1, 2, 3), signal: () => tp.setTimeout(1, 2, { signal: 5 }), ref: () => tp.setImmediate(1, { ref: 1 }), aborted: () => tp.setTimeout(1, 2, { signal: AbortSignal.abort("why") }), wait: () => tp.scheduler.wait(2), yield: () => tp.scheduler.yield(), ivd: () => tp.setInterval("x").next() })) await f().then((v) => log(n, "->", v), (e) => log(n, e.name, e.code, e.message, e.cause));
let k = 0; for await (const v of tp.setInterval(1, "every")) { log(v); if (++k === 3) break; }
{ const c = new AbortController(); try { let n = 0; for await (const v of tp.setInterval(1, "s", { signal: c.signal })) if (++n === 2) c.abort(); } catch (e) { log(e.name, e.code); } }
{ using x = setTimeout(() => log("never"), 1); } 
// What an event makes: immediates come before timers that are due by then, and before the events of the next round.
const stay = setInterval(() => {}, 1000);
await new Promise((r) => { process.once("SIGUSR2", () => { const order = []; setTimeout(() => { order.push("timer"); log(order); r(); }, 1); setImmediate(() => order.push("immediate")); const until = Date.now() + 5; while (Date.now() < until); }); process.kill(process.pid, "SIGUSR2"); });
await new Promise((r) => { let events = 0, is_over = false; const again = () => { if (++events === 1) setImmediate(() => { log("events before the immediate", events); is_over = true; r(); }); if (events < 50 && !is_over) process.kill(process.pid, "SIGUSR2"); }; process.on("SIGUSR2", again); again(); });
clearInterval(stay);
