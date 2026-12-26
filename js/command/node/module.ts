// `node:module`: implemented in Blood (pkg/bless/src/lib/loader_common.blood).
interface NodeModule {
  Module: unknown;
  builtinModules: string[];
  isBuiltin: (name: string) => boolean;
  createRequire: (from: unknown) => unknown;
  findPackageJSON: (specifier: string | URL, base?: string | URL) => string | undefined;
  stripTypeScriptTypes: (code: string, options?: { mode?: "strip" | "transform" }) => string;
  wrap: (code: string) => string;
  syncBuiltinESMExports: () => void;
  registerHooks: (hooks: object) => object;
  register: () => never;
  enableCompileCache: () => { status: number };
  getCompileCacheDir: () => undefined;
  flushCompileCache: () => void;
  findSourceMap: () => undefined;
}
const _mod = __ps_lib("node/module") as NodeModule;
export const Module = _mod.Module;
export const builtinModules = _mod.builtinModules;
export const isBuiltin = _mod.isBuiltin;
export const createRequire = _mod.createRequire;
export const findPackageJSON = _mod.findPackageJSON;
export const stripTypeScriptTypes = _mod.stripTypeScriptTypes;
export const wrap = _mod.wrap;
export const syncBuiltinESMExports = _mod.syncBuiltinESMExports;
export const registerHooks = _mod.registerHooks;
export const register = _mod.register;
export const enableCompileCache = _mod.enableCompileCache;
export const getCompileCacheDir = _mod.getCompileCacheDir;
export const flushCompileCache = _mod.flushCompileCache;
export const findSourceMap = _mod.findSourceMap;
export default Module;
