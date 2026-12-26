// Modules: how they find each other's names, and in which order they run. Implemented in Blood (pkg/bless/src/lib/loader_graph.blood).

type Unit = (...args: unknown[]) => unknown;
interface ModuleRecord {
  readonly url: string;
  names: Map<string, [unknown, number]>;
  late: ((name: string, isSure: boolean) => [unknown, number] | undefined) | undefined;
}

interface GraphApi {
  sourceModule: (
    url: string, source: string | Uint8Array, file: string, meta: object, dynamicImport: unknown,
    load: (specifier: string, isJson: boolean) => ModuleRecord, add: (record: ModuleRecord) => void,
  ) => ModuleRecord;
  madeModule: (url: string, names: string[], fill: (set: (name: string, value: unknown) => void) => unknown) => ModuleRecord;
  link: (record: ModuleRecord) => void;
  evaluate: (record: ModuleRecord) => Promise<void> | undefined;
  namespaceOf: (record: ModuleRecord) => object;
  dynamicImport: (load: (specifier: string, isJson: boolean) => ModuleRecord) => (specifier: unknown, options?: unknown) => Promise<object>;
}

const _graph = __ps_lib("command/graph") as GraphApi;
const _sourceModule = _graph.sourceModule;
const _madeModule = _graph.madeModule;
const _link = _graph.link;
const _evaluate = _graph.evaluate;
const _namespaceOf = _graph.namespaceOf;
const _dynamicImport = _graph.dynamicImport;
