// What a stream can be made from.
import { Duplex, Readable } from "node:stream";
const said = async (name, made) => { try { console.log(name, await made()); } catch (e) { console.log(name, e.name, e.code, e.message); } };
await said("text", () => Readable.from("text").toArray()); await said("bytes", () => Readable.from(Buffer.from("ab")).toArray()); await said("options", () => Readable.from("text", { objectMode: false, read() { this.push("mine"); } }).setEncoding("utf8").toArray());
await said("promises", () => Readable.from([Promise.resolve(1), 2]).toArray()); await said("map", () => Readable.from(new Map([["k", "v"]])).toArray()); await said("duplex", () => Duplex.from("abc").toArray()); await said("later", () => Duplex.from(Promise.resolve("later")).toArray());
class Own extends Readable { _destroy(error, done) { console.log("destroy", this instanceof Own, error?.message); super._destroy(error, done); } }
const own = Own.from((function* () { try { yield 1; yield 2; } finally { console.log("closed"); } })()); own.on("close", () => console.log("close", own.destroyed)); for await (const x of own) { console.log(x); break; }
console.log(Object.prototype.toString.call(globalThis), Object.keys(globalThis).includes("Symbol(Symbol.toStringTag)"));
