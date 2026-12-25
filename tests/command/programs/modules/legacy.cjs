#!/usr/bin/env node
var self = this; x = 5; console.log(module.exports === self, typeof require, __filename.split("/").pop(), x, require.main === module, module.paths.length > 0, require("./sub"), require("./data").a);
with ({ y: 1 }) console.log(y); console.log(new Function("return 7")(), eval("x+1")); const { x: q } = require("esm/lib/x"); console.log(q); import("esm").then((m) => console.log(m.default));
process.stdout.write("no newline\n"); console.error("to stderr"); process.nextTick(() => console.log("tick")); Promise.resolve().then(() => console.log("micro")); setImmediate(() => console.log("immediate")); console.table([{ a: 1, b: "x" }]);
