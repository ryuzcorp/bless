// `node:module`: the loader of js/command/load.ts, for programs.
import { loader } from "node:internal/command";
import { fileURLToPath } from "node:url";

interface Loaded { filename: string; paths: string[]; require: (name: string) => unknown }
type Create = (new (id: string) => Loaded) & Record<string, unknown> & { _nodeModulePaths: (from: string) => string[]; _resolveFilename: unknown };
const Module = loader.Module as Create;

export const builtinModules = [...loader.names];
export const isBuiltin = (name: string): boolean => loader.names.includes(name.replace(/^node:/, ""));
export const createRequire = (from: unknown): unknown => {
  const text = from instanceof URL ? from.href : from;
  if (typeof text !== "string" || !(text.startsWith("/") || text.startsWith("file:"))) {
    throw Object.assign(new TypeError(`The argument 'filename' must be a file URL object, file URL string, or absolute path string. Received ${String(text)}`), { code: "ERR_INVALID_ARG_VALUE" });
  }
  const path = text.startsWith("file:") ? fileURLToPath(text) : text;
  const module = new Module(path);
  module.filename = path;
  module.paths = Module._nodeModulePaths(path.slice(0, Math.max(path.lastIndexOf("/"), 1)));
  return (Module._requireFor as (m: Loaded) => unknown)(module);
};
export const findPackageJSON = (specifier: string | URL, base?: string | URL): string | undefined => {
  const path = (of: string | URL): string => { const text = String(of); return text.startsWith("file:") ? fileURLToPath(text) : text; };
  const from = base === undefined ? path(specifier) : (createRequire(base) as { resolve: (name: string) => string }).resolve(String(specifier));
  for (let dir = from; dir !== "/"; ) {
    dir = dir.slice(0, Math.max(dir.lastIndexOf("/"), 1));
    const file = `${dir === "/" ? "" : dir}/package.json`;
    if (Array.isArray(__bless_file(null, "status", file, true))) return file;
  }
  return undefined;
};
export const stripTypeScriptTypes = (code: string, { mode = "strip" }: { mode?: "strip" | "transform" } = {}): string => {
  const text = mode === "strip" ? __bless_module("strip", code) : __bless_module("transform", code, "file.ts", "module", {});
  if (typeof text === "string") return text;
  throw Object.assign(new SyntaxError((text as HostRefusal).message), { code: "ERR_INVALID_TYPESCRIPT_SYNTAX" });
};
export const wrap = (code: string): string => `(function (exports, require, module, __filename, __dirname) { ${code}\n});`;
export const syncBuiltinESMExports = (): void => { loader.syncBuiltins(); };
export const registerHooks = (hooks: object): object => loader.registerHooks(hooks);
export const register = (): never => { throw Object.assign(new Error("module.register is not supported by Bless; module.registerHooks is"), { code: "ERR_NOT_SUPPORTED" }); };
export const enableCompileCache = (): { status: number } => ({ status: 3 });
export const getCompileCacheDir = (): undefined => undefined;
export const flushCompileCache = (): void => {};
export const findSourceMap = (): undefined => undefined;

Object.assign(Module, {
  Module, builtinModules, isBuiltin, createRequire, findPackageJSON, stripTypeScriptTypes, wrap, syncBuiltinESMExports, registerHooks, register, enableCompileCache,
  getCompileCacheDir, flushCompileCache, findSourceMap, _pathCache: Object.create(null),
  runMain: () => { throw new Error("The program runs already"); },
});
export { Module };
export default Module;
