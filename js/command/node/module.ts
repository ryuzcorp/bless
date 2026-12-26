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
export const {
  Module, builtinModules, isBuiltin, createRequire, findPackageJSON,
  stripTypeScriptTypes, wrap, syncBuiltinESMExports, registerHooks,
  register, enableCompileCache, getCompileCacheDir, flushCompileCache, findSourceMap,
} = _mod;
export default Module;
