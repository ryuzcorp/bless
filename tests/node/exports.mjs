// What Node's modules export, Bless's do too, but for what loader.blood lists as left out: that can be imported, and refuses
// to be used. Run with Node, and the path of bless. Names that Node has for Windows or for itself do not count.
import { execFileSync } from "node:child_process";
import { builtinModules } from "node:module";
import { fileURLToPath } from "node:url";

const names = async (module) => Object.keys(await import(`node:${module}`));
/** The names whose value is not the one that the default export has: a copy of it from too early, for one. */
const others = async (module) => { const all = await import(`node:${module}`); return Object.keys(all).filter((name) => !/^(default|module\.exports)$/.test(name) && !Object.is(all[name], all.default[name])); };

if (process.argv[2] === "list") {
  const found = {};
  for (const module of process.argv[3].split(",")) found[module] = { all: await names(module), others: await others(module) };
  console.log(JSON.stringify(found));
} else {
  const bless = process.argv[2];
  const run = (code) => execFileSync(bless, ["--input-type=module", "-e", code], { encoding: "utf8" });
  // These Bless leaves out as a whole.
  const absent = ["cluster", "dgram", "domain", "http2", "inspector", "inspector/promises", "repl", "trace_events"];
  const modules = builtinModules.filter((module) => !module.startsWith("_") && !module.includes(":") && !absent.includes(module));
  const theirs = JSON.parse(execFileSync(bless, [fileURLToPath(import.meta.url), "list", modules.join()], { encoding: "utf8" }));
  let failed = 0;
  let refused = 0;
  for (const module of modules) {
    const ours = await names(module), own = await others(module);
    const strange = theirs[module].others.filter((name) => ours.includes(name) && !own.includes(name));
    if (strange.length > 0) { console.log(`FAIL  node:${module} exports something else than it has as ${strange.join(" ")}`); failed++; }
    const missing = ours.filter((name) => !theirs[module].all.includes(name) && !(module === "constants" && /^UV_FS_O_|^RSA_SSLV23/.test(name)));
    if (missing.length === 0) continue;
    try {
      run(`import { ${missing.map((name, i) => `${name} as n${i}`)} } from "node:${module}"; void [${missing.map((_, i) => `n${i}`)}]`);
      refused += missing.length;
    } catch (error) {
      console.log(`FAIL  node:${module} lacks some of ${missing.join(" ")}\n${error.stderr.split("\n")[0]}`);
      failed++;
    }
  }
  // A style of `inspect.colors`, one of their own, and no color for what is no terminal.
  const styled = `import { inspect, styleText } from "node:util"; inspect.colors.own = [1, 22]; const o = { validateStream: false };
    console.log(JSON.stringify([...Object.keys(inspect.colors), "none", "#f80", ["bold", "red"], ["red", "none", "dim"]].map((style) =>
      ["x", "a\\x1b[39mb", "a\\x1b[22mb\\x1b[22m", "\\x1b[39m\\x1b[39m", "a\\x1b[39m"].map((text) => styleText(style, text, o))).concat(styleText("red", "x"))))`;
  try {
    if (run(styled) !== execFileSync(process.execPath, ["--input-type=module", "-e", styled], { encoding: "utf8" })) throw new Error("other colors");
  } catch (error) {
    console.log(`FAIL  util.styleText: ${(error.stderr ?? error.message).split("\n")[0]}`);
    failed++;
  }
  console.log(`${failed === 0 ? "ok" : "FAIL"}  exports of ${modules.length} modules, ${refused} names only to import`);
  process.exitCode = failed === 0 ? 0 : 1;
}
