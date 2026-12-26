// `node:internal/nub`: implemented in Blood (pkg/bless/src/lib/nub.blood).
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
export const {
  loadTsconfig, resolveTs, detectModuleInfo, transformCached,
  jsoncToJs, json5ToJs, yamlToJs, tomlToJs, warmThreadpool, onFirstLoopTurn,
} = _nub;
export default _nub;
