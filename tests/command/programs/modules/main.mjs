import fs, { readFileSync, existsSync } from "node:fs"; import path from "path"; import def, { live, bump } from "esm"; import { x } from "esm/lib/x"; import dual from "dual"; import { named, late, count } from "cjs"; import cjs from "cjs"; import * as ns from "cjs"; import data from "./data.json" with { type: "json" };
import { createRequire } from "node:module"; import { setTimeout as sleep } from "node:timers/promises"; import EventEmitter, { once } from "events";
const require = createRequire(import.meta.url);
bump(); console.log(def, live, x, dual, require("dual"), named, late(), count, cjs === require("cjs"), Object.keys(ns), data);
console.log(import.meta.filename.endsWith("main.mjs"), path.basename(import.meta.dirname), import.meta.resolve("esm").endsWith("modules/node_modules/esm/main.js"));
try { await import("esm/hidden/a"); } catch (e) { console.log(e.code) } try { await import("nope") } catch (e) { console.log(e.code, e.message.split(" imported")[0]) } try { require("nope") } catch (e) { console.log(e.code) }
fs.mkdirSync("out/a/b", { recursive: true }); fs.writeFileSync("out/a/x.txt", "hello"); fs.appendFileSync("out/a/x.txt", " world"); console.log(readFileSync("out/a/x.txt", "utf8"), existsSync("nope"), fs.statSync("out/a/x.txt").size, fs.readdirSync("out", { recursive: true }));
try { readFileSync("nope") } catch (e) { console.log(e.message, e.errno, e.code) }
console.log(await fs.promises.readFile("out/a/x.txt", "utf8")); fs.createReadStream("out/a/x.txt", { encoding: "utf8", start: 6 }).on("data", (d) => console.log("stream", d)).on("close", () => { fs.rmSync("out", { recursive: true }); console.log("gone", !existsSync("out")) });
await sleep(5); const e = new EventEmitter(); setTimeout(() => e.emit("go", 5), 1); console.log(await once(e, "go"));
process.on("exit", (c) => console.log("exit", c)); process.on("beforeExit", () => console.log("before")); process.exitCode = 3; const t = setTimeout(() => {}, 100000); t.unref();
import * as getters from "./sub/getters.cjs";
console.log(Object.keys(getters));
