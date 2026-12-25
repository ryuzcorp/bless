// Modules: how they find each other's names, and in which order they run. `__ps_compile` makes a unit of each, whose
// imports and exports live in cells (pkg/bless/src/compiler/unit.blood); connecting two modules is giving both the same
// cell. Where modules come from is somebody else's business.

interface UnitLinks {
  async: boolean;
  names: number;
  requests: [specifier: string, isJson: boolean][];
  imports: [request: number, name: string, cell: number][];
  exports: [name: string, cell: number][];
  /// Exports of another module's names; `*` is all of that module as one object.
  passed: [name: string, request: number, from: string][];
  stars: number[];
}
type Unit = (...args: unknown[]) => unknown;
type Cell = [unit: Unit, index: number];

/// "new" until its imports are connected; "running" while it or what it asks for does; "waiting" once all of its cycle
/// has started and something in it is not done.
type ModuleState = "new" | "linking" | "linked" | "running" | "waiting" | "done" | "failed";

class ModuleRecord {
  readonly url: string;
  state: ModuleState = "new";
  error: unknown;
  /// By request number.
  requested: ModuleRecord[] = [];
  names = new Map<string, Cell>();
  passed: UnitLinks["passed"] = [];
  stars: number[] = [];
  /// Binds the names it imports, and makes the functions that it declares, which others may call before it runs.
  link: () => void = () => {};
  start: () => void = () => {};
  /// Runs the module's own code; a promise if it uses `await` at its top level.
  run: () => unknown = () => undefined;
  isAsync = false;
  // What the specification calls [[DFSIndex]], [[DFSAncestorIndex]], [[CycleRoot]], [[AsyncEvaluationOrder]],
  // [[PendingAsyncDependencies]], [[AsyncParentModules]] and [[TopLevelCapability]].
  index = 0;
  ancestor = 0;
  cycleRoot: ModuleRecord = this;
  order = 0;
  pending = 0;
  waiting: ModuleRecord[] = [];
  settled: Promise<void> | undefined;
  settle: [resolve: () => void, reject: (e: unknown) => void] | undefined;
  namespace: object | undefined;
  namespaceCell: Cell | undefined;
  /// Names that are known only after it has run, as for CommonJS: called with each one that is asked for. It has to be sure
  /// if the name may be that of another module.
  late: ((name: string, isSure: boolean) => Cell | undefined) | undefined;
  constructor(url: string) { this.url = url; }
}

const _IMPORT_CELL = 0, _META_CELL = 1;

/// A module of JavaScript. `load` finds the module that a request means.
const _sourceModule = (
  url: string, source: string | Uint8Array, file: string, meta: object, dynamicImport: unknown, load: (specifier: string, isJson: boolean) => ModuleRecord, add: (record: ModuleRecord) => void,
): ModuleRecord => {
  const [unit, links] = __ps_compile(source, file) as [Unit, UnitLinks];
  const record = new ModuleRecord(url);
  __ps_cell_set(unit, _IMPORT_CELL, dynamicImport);
  __ps_cell_set(unit, _META_CELL, meta);
  for (const [name, cell] of links.exports) record.names.set(name, [unit, cell]);
  record.passed = links.passed;
  record.stars = links.stars;
  // Known before its requests are followed, which may lead back here.
  add(record);
  record.requested = links.requests.map(([specifier, isJson]) => load(specifier, isJson));
  let body: Iterator<unknown> | AsyncIterator<unknown>;
  record.link = () => {
    for (const [request, name, cell] of links.imports) {
      const from = record.requested[request];
      const target = name === "*" ? _namespaceCell(from) : _find(from, name);
      if (target === null) throw new SyntaxError(`The requested module '${links.requests[request][0]}' contains conflicting star exports for name '${name}'`);
      if (target === undefined) throw new SyntaxError(`The requested module '${links.requests[request][0]}' does not provide an export named '${name}'`);
      __ps_bind(unit, cell, ...target);
    }
    for (const [name, request] of links.passed) {
      const target = _find(record, name);
      if (!target) throw new SyntaxError(`The requested module '${links.requests[request][0]}' ${target === null ? "contains conflicting star exports for name" : "does not provide an export named"} '${name}'`);
    }
  };
  record.start = () => { body = unit() as typeof body; };
  record.run = () => { const step = body.next(); return links.async ? step : undefined; };
  record.isAsync = links.async;
  return record;
};

/// A module that no JavaScript wrote: `fill` gets the function that sets one of its names.
const _madeModule = (url: string, names: string[], fill: (set: (name: string, value: unknown) => void) => unknown): ModuleRecord => {
  const record = new ModuleRecord(url), cells = __ps_cells(names.length) as Unit;
  names.forEach((name, i) => { record.names.set(name, [cells, i]); });
  record.run = () => fill((name, value) => {
    const cell = record.names.get(name);
    if (cell) __ps_cell_set(...cell, value);
  });
  return record;
};

/// Its namespace, always in the same cell, so that two stars that reach it agree.
const _namespaceCell = (record: ModuleRecord): Cell => {
  if (record.namespaceCell) return record.namespaceCell;
  const cell = __ps_cells(1) as Unit;
  record.namespaceCell = [cell, 0];
  __ps_cell_set(cell, 0, _namespaceOf(record));
  return record.namespaceCell;
};

/// The cell that `name` of a module is in: nothing if it has none, and null if two of its stars have different ones.
const _find = (record: ModuleRecord, name: string, seen: [ModuleRecord, string][] = []): Cell | undefined | null => {
  if (seen.some(([r, n]) => r === record && n === name)) return undefined;
  seen.push([record, name]);
  const own = record.names.get(name);
  if (own) return own;
  const passed = record.passed.find(([exported]) => exported === name);
  if (passed) {
    const from = record.requested[passed[1]];
    return passed[2] === "*" ? _namespaceCell(from) : _find(from, passed[2], seen);
  }
  if (name === "default" && !record.late) return undefined;
  let found: Cell | undefined;
  for (const star of record.stars) {
    const other = _find(record.requested[star], name, seen);
    if (other === null) return null;
    if (other === undefined) continue;
    if (found && !_isSame(found, other)) return null;
    found = other;
  }
  return found ?? record.late?.(name, seen.length > 1);
};
const _isSame = ([a, i]: Cell, [b, j]: Cell): boolean => a === b && i === j;

const _exportNames = (record: ModuleRecord, seen = new Set<ModuleRecord>()): string[] => {
  if (seen.has(record)) return [];
  seen.add(record);
  const names = new Set([...record.names.keys(), ...record.passed.map(([name]) => name)]);
  for (const star of record.stars) for (const name of _exportNames(record.requested[star], seen)) if (name !== "default") names.add(name);
  return [...names];
};

/// The object that `import * as` and `import()` give: it has the exports as they are now, and nothing can change it.
const _namespaceOf = (record: ModuleRecord): object => {
  if (record.namespace) return record.namespace;
  const cells = new Map<string, Cell>();
  const target = Object.create(null) as Record<PropertyKey, unknown>;
  record.namespace = new Proxy(target, {
    get: (_, key) => {
      if (typeof key === "symbol") return key === Symbol.toStringTag ? "Module" : undefined;
      const cell = cells.get(key);
      return cell && __ps_cell_get(...cell);
    },
    has: (_, key) => key === Symbol.toStringTag || cells.has(key as string),
    ownKeys: () => [...cells.keys(), Symbol.toStringTag],
    getOwnPropertyDescriptor: (_, key) => {
      const cell = cells.get(key as string);
      if (cell) return { value: __ps_cell_get(...cell), writable: true, enumerable: true, configurable: false };
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
    defineProperty: (_, key, given) => {
      const cell = cells.get(key as string);
      if (!cell) return typeof key === "symbol" && Reflect.defineProperty(target, key, given);
      return given.configurable !== true && given.enumerable !== false && !given.get && !given.set && given.writable !== false
        && (!("value" in given) || Object.is(given.value, __ps_cell_get(...cell)));
    },
    deleteProperty: (_, key) => key !== Symbol.toStringTag && !cells.has(key as string),
    set: () => false,
    isExtensible: () => false,
    preventExtensions: () => true,
    getPrototypeOf: () => null,
    setPrototypeOf: (_, proto) => proto === null,
  });
  // Only now: one of the names may be this object.
  for (const name of _exportNames(record).sort()) {
    const cell = _find(record, name);
    if (!cell) continue;
    cells.set(name, cell);
    Object.defineProperty(target, name, { value: undefined, writable: true, enumerable: true, configurable: false });
  }
  Object.defineProperty(target, Symbol.toStringTag, { value: "Module" });
  Object.preventExtensions(target);
  return record.namespace;
};

/// Connects a module and everything it reaches. A name that is missing is an error before any of it runs.
const _link = (record: ModuleRecord): void => {
  const reached: ModuleRecord[] = [];
  const visit = (each: ModuleRecord): void => {
    if (each.state !== "new") return;
    each.state = "linking";
    reached.push(each);
    each.requested.forEach(visit);
  };
  visit(record);
  try {
    for (const each of reached) each.link();
    for (const each of reached) each.start();
    for (const each of reached) each.state = "linked";
  } catch (e) {
    // It may work later, when a file has changed or a cache was cleared.
    for (const each of reached) each.state = "new";
    throw e;
  }
};

/// Runs a module after those it asks for, each once. The answer is a promise if any of it waits. This is the
/// specification's Evaluate(): modules that ask for each other form a cycle, which is done as one.
const _evaluate = (record: ModuleRecord): Promise<void> | undefined => {
  if (record.state === "done" || record.state === "waiting") record = record.cycleRoot;
  if (record.state === "failed") throw record.error;
  if (record.settled) return record.settled;
  if (_isDone(record)) return undefined;
  const stack: ModuleRecord[] = [];
  try {
    _evaluateInner(record, stack, 0);
  } catch (e) {
    for (const each of stack) { each.state = "failed"; each.error = e; }
    throw e;
  }
  if (_isDone(record)) return undefined;
  const promise = new Promise<void>((resolve, reject) => { record.settle = [resolve, reject]; });
  // Whoever asked gets the error; it is no unhandled one.
  promise.catch(() => {});
  return record.settled = promise;
};

// A function, because running a module changes its state behind the type checker's back.
const _isDone = (record: ModuleRecord): boolean => record.state === "done";

const _evaluateInner = (record: ModuleRecord, stack: ModuleRecord[], index: number): number => {
  if (record.state === "failed") throw record.error;
  if (record.state !== "linked") return index;
  record.state = "running";
  record.index = record.ancestor = index++;
  stack.push(record);
  for (const asked of record.requested) {
    index = _evaluateInner(asked, stack, index);
    let each = asked;
    if (each.state === "running") record.ancestor = Math.min(record.ancestor, each.ancestor);
    else {
      each = each.cycleRoot;
      if (each.state === "failed") throw each.error;
    }
    if (each.order > 0 && each.state !== "done") {
      record.pending++;
      each.waiting.push(record);
    }
  }
  if (record.pending > 0 || record.isAsync) {
    record.order = ++_order;
    if (record.pending === 0) _runAsync(record);
  } else record.run();
  if (record.ancestor === record.index) for (;;) {
    const each = stack.pop()!;
    each.state = each.order > 0 ? "waiting" : "done";
    each.cycleRoot = record;
    if (each === record) break;
  }
  return index;
};

let _order = 0;
const _runAsync = (record: ModuleRecord): void => {
  (async () => { await record.run(); })().then(() => { _finished(record); }, (e: unknown) => { _failed(record, e); });
};
const _finished = (record: ModuleRecord): void => {
  if (record.state === "failed") return;
  record.state = "done";
  record.settle?.[0]();
  const ready: ModuleRecord[] = [];
  const gather = (each: ModuleRecord): void => {
    for (const parent of each.waiting) {
      if (ready.includes(parent) || parent.cycleRoot.state === "failed" || --parent.pending > 0) continue;
      ready.push(parent);
      if (!parent.isAsync) gather(parent);
    }
  };
  gather(record);
  for (const each of ready.sort((a, b) => a.order - b.order)) {
    if (each.state === "done" || each.state === "failed") continue;
    if (each.isAsync) { _runAsync(each); continue; }
    try { each.run(); } catch (e) { _failed(each, e); continue; }
    each.state = "done";
    each.settle?.[0]();
  }
};
const _failed = (record: ModuleRecord, e: unknown): void => {
  if (record.state === "failed") return;
  record.state = "failed";
  record.error = e;
  for (const parent of record.waiting) _failed(parent, e);
  record.settle?.[1](e);
};

/// `import()`: `load` finds what it names. All that goes wrong is a rejection.
const _dynamicImport = (load: (specifier: string, isJson: boolean) => ModuleRecord) => async (specifier: unknown, options?: unknown): Promise<object> => {
  const name = `${specifier as string}`;
  let isJson = false;
  if (options !== undefined) {
    if (typeof options !== "object" && typeof options !== "function" || options === null) throw new TypeError("The second argument of import() must be an object");
    const given = (options as { with?: unknown }).with;
    if (given !== undefined) {
      if (typeof given !== "object" && typeof given !== "function" || given === null) throw new TypeError("The 'with' option of import() must be an object");
      for (const [key, value] of Object.entries(given)) {
        if (typeof value !== "string") throw new TypeError("An import attribute must be a string");
        if (key !== "type") throw new TypeError(`Import attribute "${key}" is not supported`);
        isJson = value === "json";
      }
    }
  }
  const record = load(name, isJson);
  // Never in the middle of running the module that asked, which may be the one it asks for.
  await undefined;
  _link(record);
  await _evaluate(record);
  return _namespaceOf(record);
};
