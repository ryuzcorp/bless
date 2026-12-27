// `node:vm`: implemented in Blood (pkg/bless/src/lib/node_vm.blood).
const _vm = __ps_lib("node/vm") as Record<string, unknown>;
export const { Script, runInThisContext, compileFunction, isContext, createContext, runInContext, runInNewContext, constants, measureMemory } = _vm;
export default _vm;
