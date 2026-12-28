// What command line programs of npm do, and Bless once did not.
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import http from "node:http";
import { createRequire, registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { getHeapStatistics } from "node:v8";
import { styleText } from "node:util";

const require = createRequire(import.meta.url);
const dir = fs.mkdtempSync(join(tmpdir(), "npm-"));
const file = (name, text) => (fs.writeFileSync(join(dir, name), text), join(dir, name));
const ran = (...args) => String(spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8" }).stdout).trim();

console.log("functions of the engine as callbacks", ["a", "b"].map(Symbol.for), await Promise.all([1, 2].map(Promise.resolve, Promise)));
console.log("who started it", typeof process.send, typeof process.disconnect, process.connected);
console.log("colors", JSON.stringify(styleText("redBright", "x", { validateStream: false })), JSON.stringify(styleText(["bold", "#ff8800"], "x", { validateStream: false })));
console.log("a limit to size caches by", getHeapStatistics().heap_size_limit > 1e8);

// Modules that are looked through, and used only if a program needs them.
console.log("inspector", Object.keys(require("inspector")).includes("Session"), require("inspector").url(), typeof { ...require("inspector") }.open);
console.log("http2", {} instanceof (await import("node:http2")).Http2ServerResponse, require("cluster").isPrimary);

// Generated code.
const chain = (length, each, by) => new Function("a", `return ${Array.from({ length }, (_, i) => each(i)).join(by)}`);
console.log("long chains", chain(5000, (i) => `a === ${i}`, " || ")(4999), chain(5000, (i) => `a > ${i}`, " && ")(5000), chain(5000, () => "a", " ?? ")(null));

// `export * from` as Babel and TypeScript write it.
file("one.cjs", "exports.one = 1; exports.two = 2;");
file("three.cjs", "exports.three = 3;");
file("babel.cjs", `Object.defineProperty(exports, "__esModule", { value: true });
var _names = { own: true }; exports.own = 0;
var _one = require("./one.cjs");
Object.keys(_one).forEach(function (key) {
  if (key === "default" || key === "__esModule") return;
  if (Object.prototype.hasOwnProperty.call(_names, key)) return;
  Object.defineProperty(exports, key, { enumerable: true, get: function () { return _one[key]; } });
});
const lib = { __exportStar(from, to) { Object.assign(to, from); } };
lib.__exportStar(require("./three.cjs"), exports);`);
file("either.cjs", `if (false) module.exports = require("./one.cjs"); else module.exports = require("./three.cjs");`);
for (const name of ["babel.cjs", "either.cjs"]) console.log(name, Object.keys(await import(join(dir, name))).filter((key) => key !== "module.exports").join());

// Import attributes are for the hooks.
file("dep.mjs", "export default 1;");
for (const attributes of [{ cf: "x" }, { type: "nope" }]) await import(join(dir, "dep.mjs"), { with: attributes }).catch((error) => console.log(error.code));
file("asks.mjs", `import one from "./dep.mjs" with { type: "worker", cf: "no" }; export default one;`);
const hooks = registerHooks({ resolve(name, context, next) {
  if (!name.endsWith("dep.mjs")) return next(name, context);
  const code = `export default ${JSON.stringify(JSON.stringify(context.importAttributes))}`;
  return { url: "data:text/javascript," + encodeURIComponent(code), format: "module", shortCircuit: true, importAttributes: {} };
} });
console.log("declared", Object.entries(JSON.parse((await import(join(dir, "asks.mjs"))).default)).sort().join(" "));
hooks.deregister();

// Files without an ending, conditions, and one program in place of another.
file("package.json", '{ "type": "module", "imports": { "#dev": { "development": "./dep.mjs", "default": "./three.cjs" } } }');
console.log("no ending", ran(file("tool", "console.log(await 1, typeof require);")));
file("dev.js", 'import dev from "#dev"; console.log(dev);');
console.log("conditions", ran("--conditions=development", "dev.js"), ran("-C", "development", "dev.js"), ran("dev.js"));
console.log("execve", ran("--no-warnings", "-e", 'process.execve("/bin/sh", ["sh", "-c", "echo $0 $A"], { A: "1" })'));
console.log("run", ran(file("starts.cjs", 'require("module").runMain(require("path").join(__dirname, "says.cjs"));'), file("says.cjs", 'console.log("said", require.main?.filename.endsWith("says.cjs"));') && ""));

// The agents of npm's packages have setters, and look for `node:https` in the stack.
class Agent extends http.Agent {
  #made = true;
  get protocol() { return new Error().stack.includes("node:https:") ? "https:" : "http:"; }
  set protocol(value) { if (#made in this) console.log("not in the constructor", value); }
}
console.log("agent", Object.hasOwn(new Agent(), "protocol"));
const request = (await import("node:https")).request("https://127.0.0.1:1/", { agent: new Agent() });
request.on("error", (error) => console.log("https", error.code));
await new Promise((done) => request.on("close", done));

const timing = performance.markResourceTiming({ startTime: 1, endTime: 5, encodedBodySize: 7, decodedBodySize: 8, finalConnectionTimingInfo: { connectionStartTime: 2 } }, "http://x/", "fetch", globalThis, "", {}, 200);
console.log("timing", timing.name, timing.duration, timing.connectStart, timing.transferSize, performance.getEntriesByType("resource").length);
fs.rmSync(dir, { recursive: true });
