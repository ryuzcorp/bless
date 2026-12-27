// What `node:vm` does in the context of the program.
const vm = require("node:vm");
globalThis.seen = 1;
console.log(vm.runInThisContext("seen + 1"), vm.runInThisContext("var made = 5; made * 2"), globalThis.made, typeof require);
const script = new vm.Script("seen++; seen", { filename: "/tmp/of.js" });
console.log(script.runInThisContext(), script.runInThisContext(), seen, script instanceof vm.Script);
console.log(vm.runInThisContext("(function (exports, require) { exports.a = require(1); })").length);
try { vm.runInThisContext("\n  throw new Error('there')", { filename: "/tmp/where.js" }); } catch (e) { console.log(e.message, /where\.js:2:\d+/.test(e.stack)); }
try { new vm.Script("let = ;", "/tmp/wrong.js"); } catch (e) { console.log(e.name); }
const add = vm.compileFunction("return a + b + seen", ["a", "b"]);
console.log(add(1, 2), add.length, vm.isContext({}));
for (const wrong of [() => vm.runInThisContext(1), () => vm.isContext(), () => vm.compileFunction(5), () => vm.Script("1")]) try { wrong(); } catch (e) { console.log(e.name, e.code); }
