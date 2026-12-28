// `node:module`: implemented in Blood (pkg/bless/src/lib/loader_common.blood).
interface NodeModule {
  Module: unknown;
  constants: { compileCacheStatus: { FAILED: number; ENABLED: number; ALREADY_ENABLED: number; DISABLED: number } };
  SourceMap: unknown;
  getSourceMapsSupport: () => { enabled: boolean; nodeModules: boolean; generatedCode: boolean };
  setSourceMapsSupport: (enabled: boolean, options?: { nodeModules?: boolean; generatedCode?: boolean }) => void;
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
const _mod = __ps_lib("node/module") as NodeModule & Record<string, unknown>;
export const {
  Module, builtinModules, isBuiltin, createRequire, findPackageJSON,
  stripTypeScriptTypes, wrap, syncBuiltinESMExports, registerHooks,
  register, enableCompileCache, getCompileCacheDir, flushCompileCache, findSourceMap,
  constants, SourceMap, getSourceMapsSupport, setSourceMapsSupport,
  _cache, _extensions, _findPath, _initPaths, _load, _nodeModulePaths, _pathCache, _preloadModules, _resolveFilename, _resolveLookupPaths,
  globalPaths, runMain,
} = _mod;
export default Module;
