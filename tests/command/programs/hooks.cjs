// `module.registerHooks`: other languages, modules that are no files, and others in the place of those that are.
const { registerHooks } = require("module");
const seen = [];
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("virtual:")) return { url: specifier, format: specifier.endsWith("common") ? "commonjs" : "module", shortCircuit: true };
    if (specifier === "asked") return next("./files.cjs?x=1", context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === "virtual:common") return { format: "commonjs", source: "exports.what = 'common ' + typeof require + __filename", shortCircuit: true };
    if (url.startsWith("virtual:")) return { format: "module", source: `import { sep } from "node:path"; export default "module" + sep; export const at = import.meta.url`, shortCircuit: true };
    if (url.endsWith("data.json")) return { format: "json", source: '{"changed":true}', shortCircuit: true };
    const loaded = next(url, context);
    if (url.startsWith("file:")) {
      seen.push([url.slice(url.lastIndexOf("/") + 1), context.format, loaded.format]);
      return { ...loaded, source: String(loaded.source).replace("typeof require", "'changed'") };
    }
    return loaded;
  },
});
console.log(require("virtual:common"), require("virtual:one").default, require("./modules/data.json"));
console.log(require("./unmarked/common.js"));
import("virtual:two").then(async ({ default: value, at }) => {
  console.log(value, at, (await import("./modules/data.json", { with: { type: "json" } })).default);
  hooks.deregister();
  try { require("virtual:three"); } catch (e) { console.log(e.code); }
  registerHooks({ resolve: (specifier) => ({ url: `file:///${specifier}` }) });
  try { require("missing"); } catch (e) { console.log(e.code, e.message); }
  console.log(seen);
});
