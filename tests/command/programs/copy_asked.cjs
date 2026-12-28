// `cp` with a filter that answers later, and an error in a listener for errors.
const fs = require("fs"), path = require("path"), os = require("os");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cp-")), at = (...names) => path.join(dir, ...names);
fs.mkdirSync(at("a", "b", "c"), { recursive: true }); for (const name of ["a/1.txt", "a/2.md", "a/b/3.txt", "a/b/c/4.md", "a/b/c/5.txt"]) fs.writeFileSync(at(name), name);
const short = (text) => text.replaceAll(dir, "");
(async () => {
  const asked = [];
  const filter = async (from, to) => { asked.push(short(`${from} ${to}`)); await new Promise((resolve) => setTimeout(resolve, 1)); return !from.endsWith(".md"); };
  console.log(await fs.promises.cp(at("a"), at("new"), { recursive: true, filter }), asked.sort(), fs.readdirSync(at("new"), { recursive: true }).sort());
  console.log(await new Promise((resolve) => fs.cp(at("a"), at("other"), { recursive: true, filter: (from) => !from.includes("b/c") }, resolve)), fs.readdirSync(at("other"), { recursive: true }).sort());
  for (const [from, options] of [["none", { filter }], ["a", { filter }], ["a", { filter: async () => { throw new Error("no"); } }], ["a", { filter: 3 }]]) {
    await fs.promises.cp(at(from), at("last"), options).then(() => console.log("copied"), (e) => console.log(e.code, short(e.message)));
  }
  try { fs.cpSync(at("a"), at("last"), { recursive: true, filter }); } catch (e) { console.log(e.code, e.message); }
  fs.rmSync(dir, { recursive: true });
  console.log(require("sys") === require("util"), require("zlib").Z_SYNC_FLUSH, Object.keys(require("zlib")).includes("Z_SYNC_FLUSH"));
  process.on("exit", () => console.log("not told"));
  process.on("uncaughtException", (e) => { console.log("heard", e.message); throw new Error("another one"); }); throw new Error("one");
})();
