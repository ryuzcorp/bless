// What stands in for the native addon of Nub (https://nubjs.com), which starts this in the place of Node. Its hooks ask
// the addon how to read TypeScript. Bless takes the types out, and does not turn anything else into JavaScript.
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { loader } from "node:internal/command";

interface Tsconfig { compilerOptions?: Record<string, unknown>; extends?: string | string[] }
interface Config { path: string | null; options: Record<string, unknown> & { paths?: Record<string, string[]> }; base: string; text: string }

const _strip = (source: string): string | HostRefusal => __bless_module("strip", source) as string | HostRefusal;
const _refusalOf = (answer: string | HostRefusal): string | undefined => typeof answer === "string" ? undefined : answer.message ?? answer.code;
/// Without comments, and without the commas that JSON does not have.
const jsoncToJson = (text: string): string =>
  text.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[^]*?\*\//g, "$1").replace(/("(?:[^"\\]|\\.)*")|,(?=\s*[}\]])/g, "$1").replace(/^\uFEFF/, "");

const _configs = new Map<string, Config>();
const _readConfig = (path: string): Config => {
  const known = _configs.get(path);
  if (known) return known;
  const text = readFileSync(path, "utf8") as string, { compilerOptions = {}, extends: parents = [] } = JSON.parse(jsoncToJson(text)) as Tsconfig;
  const config: Config = { path, options: {}, base: dirname(path), text };
  _configs.set(path, config);
  for (const parent of [parents].flat()) {
    const found = /^\.{0,2}\//.test(parent) ? resolve(dirname(path), parent.endsWith(".json") ? parent : `${parent}.json`) : (createRequire(path) as NodeRequire).resolve(parent);
    const { options, base, text } = _readConfig(found);
    Object.assign(config.options, options);
    if (options.paths) config.base = base;
    config.text += text;
  }
  Object.assign(config.options, compilerOptions);
  if (compilerOptions.baseUrl !== undefined || compilerOptions.paths !== undefined) config.base = resolve(dirname(path), String(compilerOptions.baseUrl ?? "."));
  return config;
};
interface NodeRequire { resolve: (name: string) => string }
const _nearest = (dir: string): string | null => {
  for (let at = dir; ; at = dirname(at)) {
    const path = join(at, "tsconfig.json");
    if (existsSync(path)) return path;
    if (at === dirname(at)) return null;
  }
};
const _configOf = (dir: string, explicit?: string): Config => {
  const path = explicit ?? _nearest(dir);
  return path === null ? { path: null, options: {}, base: dir, text: "" } : _readConfig(path);
};
export const loadTsconfig = (dir: string, explicit?: string): object => {
  try {
    const { path, options, text } = _configOf(dir, explicit);
    return { path, compilerOptions: path === null ? null : options, tsconfigHash: text, customConditions: options.customConditions ?? [], diagnostics: [], reportedByParent: false };
  } catch (e) {
    return { path: explicit ?? null, compilerOptions: null, tsconfigHash: "", customConditions: [], diagnostics: [(e as Error).message], reportedByParent: false };
  }
};

const _isFile = (path: string): boolean => (statSync(path, { throwIfNoEntry: false } as never) as { isFile: () => boolean } | undefined)?.isFile() === true;
/// The file for a path as TypeScript has it: without its ending, or with that of the JavaScript that would be made of it.
const _fileFor = (path: string): string | null => {
  const written = /\.([mc]?)jsx?$/.exec(path), bare = written && path.slice(0, written.index);
  const tried = [path, ...(bare ? [`${bare}.${written[1]}ts`, `${bare}.tsx`] : []), ...[".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json", "/index.ts", "/index.tsx", "/index.js"].map((end) => path + end)];
  const found = tried.find(_isFile);
  return found === undefined ? null : realpathSync(found) as string;
};
export const resolveTs = (specifier: string, parent: string, explicit?: string): string | null => {
  if (parent.includes("/node_modules/")) return null;
  const from = parent === "" ? loader.cwd() : dirname(parent);
  if (/^(?:\.{1,2}(?:\/|$)|\/)/.test(specifier)) return _fileFor(resolve(from, specifier));
  const { options: { paths = {} }, base } = _configOf(from, explicit);
  for (const [pattern, targets] of Object.entries(paths)) {
    const star = pattern.indexOf("*"), [start, end] = star < 0 ? [pattern, ""] : [pattern.slice(0, star), pattern.slice(star + 1)];
    if (star < 0 ? specifier !== pattern : !specifier.startsWith(start) || !specifier.endsWith(end) || specifier.length < start.length + end.length) continue;
    const middle = specifier.slice(start.length, specifier.length - end.length);
    for (const target of targets) {
      const found = _fileFor(resolve(base, target.replace("*", middle)));
      if (found !== null) return found;
    }
  }
  return null;
};

export const detectModuleInfo = (file: string, source: string, lang?: string): object => {
  const code = lang === undefined || lang.startsWith("ts") ? _strip(source) : source;
  const isModule = typeof code === "string" && loader.formatOf(code, file) === "module";
  return {
    hasValueEsmSyntax: isModule, hasDecorators: /^\s*@[\w$]/m.test(source), transformableSyntax: false,
    blocksCommonjs: isModule && /\bimport\.meta\b|^(?:[^\n]*[=\s(])?await\b/m.test(code),
  };
};
export const transformCached = (file: string, source: string, options: { lang?: string } | undefined, _ext: string, _config: string, _type: string, format: string): object => {
  const isTyped = options?.lang === "ts" || options?.lang === undefined;
  const code = isTyped ? _strip(source) : { code: "", message: "JSX is not supported by Bless" }, message = _refusalOf(code);
  return { format: format === "c" ? "commonjs" : "module", code: message === undefined ? code : "", errors: message === undefined ? [] : [{ message: `${message} (${file})` }] };
};

export const jsoncToJs = (source: string): string => `export default ${jsoncToJson(source)};\n`;
const _absent = (what: string) => (): never => { throw new Error(`${what} is not supported by Bless`); };
export const json5ToJs = _absent("JSON5"), yamlToJs = _absent("YAML"), tomlToJs = _absent("TOML");
/// There are no threads to make ready.
export const warmThreadpool = (): boolean => false;
export const onFirstLoopTurn = (): boolean => false;
export default { loadTsconfig, resolveTs, detectModuleInfo, transformCached, jsoncToJs, json5ToJs, yamlToJs, tomlToJs, warmThreadpool, onFirstLoopTurn };
