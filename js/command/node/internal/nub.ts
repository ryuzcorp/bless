// `node:internal/nub`: implemented in Blood (pkg/bless/src/lib/loader.blood).
interface NubNative {
  loadTsconfig: (dir: string, explicit?: string) => object;
  resolveTs: (specifier: string, parent: string, explicit?: string) => string | null;
  detectModuleInfo: (file: string, source: string, lang?: string) => object;
  transformCached: (file: string, source: string, options: object | undefined, ext: string, config: string, type: string, format: string) => object;
  jsoncToJs: (source: string) => string;
  json5ToJs: () => never;
  yamlToJs: () => never;
  tomlToJs: () => never;
  warmThreadpool: () => boolean;
  onFirstLoopTurn: () => boolean;
}
const _nub = __ps_lib("node/internal/nub") as NubNative;
export const loadTsconfig = _nub.loadTsconfig;
export const resolveTs = _nub.resolveTs;
export const detectModuleInfo = _nub.detectModuleInfo;
export const transformCached = _nub.transformCached;
export const jsoncToJs = _nub.jsoncToJs;
export const json5ToJs = _nub.json5ToJs;
export const yamlToJs = _nub.yamlToJs;
export const tomlToJs = _nub.tomlToJs;
export const warmThreadpool = _nub.warmThreadpool;
export const onFirstLoopTurn = _nub.onFirstLoopTurn;
export default _nub;
