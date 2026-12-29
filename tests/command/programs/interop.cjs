// What transpiled code and test runners ask of `require` and `process`.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const at = fs.mkdtempSync(path.join(os.tmpdir(), "interop-"));
const files = {
  "both.mjs": "export const x = 1; export default class C { v = 5 }", "names.mjs": "export let n = 1; export const add = () => ++n;",
  "says.mjs": "export default 1; export const __esModule = 'own';", "exports.mjs": "export default 1; const f = () => 2; export { f as 'module.exports' };",
  "live.mjs": "export let n = 1; export default () => ++n;",
};
for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(at, name), text);
const load = (name) => require(path.join(at, name));
const interop = (m) => m && m.__esModule ? m : { default: m };
(async () => {
  const both = load("both.mjs");
  console.log(Object.keys(both), both.__esModule, both, new (interop(both).default)().v, both === load("both.mjs"), Object.prototype.toString.call(both));
  console.log((await import(path.join(at, "both.mjs"))).__esModule, both.default === (await import(path.join(at, "both.mjs"))).default);
  const names = load("names.mjs"); names.add(); console.log(names, names.__esModule, names === await import(path.join(at, "names.mjs")));
  console.log(load("says.mjs"), load("exports.mjs")());
  const live = load("live.mjs"); live.default(); console.log(live.n);
  fs.rmSync(at, { recursive: true });
  // As Jest copies `process`.
  let proto = process; const copy = {};
  while ((proto = Object.getPrototypeOf(proto))) { if (typeof proto.constructor === "function") { proto.constructor.call(copy); console.log(proto.constructor.name); } }
})();
fs.writeFileSync("/tmp/interop-early.mjs", "export { late, late as default }; import '/tmp/interop-early2.mjs'; let late = 4; export const text = 'a b';");
fs.writeFileSync("/tmp/interop-early2.mjs", "import * as early from '/tmp/interop-early.mjs'; import util from 'node:util'; console.log(early, util.types.isProxy(early), util.types.isModuleNamespaceObject(early)); setTimeout(() => console.log([early]));");
import("/tmp/interop-early.mjs").then(() => { fs.rmSync("/tmp/interop-early.mjs"); fs.rmSync("/tmp/interop-early2.mjs"); });
