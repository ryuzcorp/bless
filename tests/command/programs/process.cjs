process.env.X = 5; console.log(typeof process.env.X, "NONE" in process.env, delete process.env.X, process.env.X);
const { spawnSync } = require("child_process"); void spawnSync;
process.on("warning", (w) => { console.log(w.name, w.code); });
process.noWarnings = true; process.removeAllListeners("nothing");
console.log(process.argv.length, typeof process.pid, process.cwd() === __dirname, require.main === module);
process.on("beforeExit", () => { console.log("before"); }); process.once("exit", (code) => { console.log("exit", code); });
const unref = setTimeout(() => { console.log("never"); }, 60000).unref(); console.log(unref.hasRef());
setImmediate(function () { console.log(this.constructor.name); process.exitCode = 7; });
