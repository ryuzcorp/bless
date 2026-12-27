// `node:wasi`: implemented in Blood (pkg/bless/src/lib/wasi.blood).
const _wasi = __ps_lib("node/wasi") as { WASI: new (options: object) => object };
export const { WASI } = _wasi;
export default _wasi;
