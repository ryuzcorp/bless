// `node:perf_hooks`: marks and measures, and who watches them. Bless measures nothing of its own accord.
import { fail, validateFunction, validateObject } from "node:internal/codes";
import { loader } from "node:internal/command";

type Detail = { detail?: unknown; startTime?: number };
type MeasureOptions = { start?: string | number; end?: string | number; duration?: number; detail?: unknown };

declare const setImmediate: (f: () => void) => void;

const _clock = loader.clock;
const _entries: PerformanceEntry[] = [], _observers = new Set<PerformanceObserver>();

export class PerformanceEntry {
  readonly name: string;
  readonly entryType: string;
  readonly startTime: number;
  readonly duration: number;
  readonly detail: unknown;
  constructor(name: string, entryType: string, startTime: number, duration: number, detail: unknown = null) {
    this.name = name;
    this.entryType = entryType;
    this.startTime = startTime;
    this.duration = duration;
    this.detail = detail;
  }
  toJSON(): object { return { name: this.name, entryType: this.entryType, startTime: this.startTime, duration: this.duration, detail: this.detail }; }
}
export class PerformanceMark extends PerformanceEntry {
  constructor(name: string, { detail = null, startTime = _clock.now() }: Detail = {}) {
    if (typeof startTime !== "number") fail("ERR_INVALID_ARG_TYPE", "startTime", "number", startTime);
    if (startTime < 0) throw Object.assign(new TypeError(`${startTime} is not a valid timestamp`), { code: "ERR_PERFORMANCE_INVALID_TIMESTAMP" });
    super(`${name}`, "mark", startTime, 0, detail === null || detail === undefined ? null : structuredClone(detail));
  }
}
export class PerformanceMeasure extends PerformanceEntry {}

const _add = <T extends PerformanceEntry>(entry: T, isKept = true): T => {
  if (isKept) _entries.push(entry);
  for (const observer of _observers) observer._take(entry);
  return entry;
};
const _named = (entries: PerformanceEntry[], args: unknown[]): PerformanceEntry[] => {
  if (args.length === 0) fail("ERR_MISSING_ARGS", "name");
  return entries.filter((entry) => entry.name === `${args[0]}` && (args[1] === undefined || entry.entryType === args[1]));
};
const _typed = (entries: PerformanceEntry[], args: unknown[]): PerformanceEntry[] => {
  if (args.length === 0) fail("ERR_MISSING_ARGS", "type");
  return entries.filter((entry) => entry.entryType === `${args[0]}`);
};
const _sorted = (entries: PerformanceEntry[]): PerformanceEntry[] => entries.toSorted((a, b) => a.startTime - b.startTime);
const _clear = (type: string, name?: string): void => {
  let kept = 0;
  if (name !== undefined) name = `${name}`;
  for (const entry of _entries) if (entry.entryType !== type || name !== undefined && entry.name !== name) _entries[kept++] = entry;
  _entries.length = kept;
};
const _timeOf = (at: string | number): number => {
  if (typeof at === "number") return at;
  const mark = _entries.findLast((entry) => entry.entryType === "mark" && entry.name === `${at}`);
  if (!mark) throw new DOMException(`The "${at}" performance mark has not been set`, "SyntaxError");
  return mark.startTime;
};

class Performance extends EventTarget {
  get timeOrigin(): number { return _clock.timeOrigin; }
  readonly nodeTiming = new PerformanceEntry("node", "node", 0, 0);
  now(): number { return _clock.now(); }
  mark(name: string, options?: Detail): PerformanceMark { return _add(new PerformanceMark(name, options ?? undefined)); }
  measure(name: string, from?: string | MeasureOptions, to?: string): PerformanceMeasure {
    const { start, end, duration, detail }: MeasureOptions = typeof from === "object" && from !== null ? from : { start: from, end: to };
    if (start !== undefined && end !== undefined && duration !== undefined) throw Object.assign(new TypeError("Must not have options.start, options.end, and options.duration specified"), { code: "ERR_PERFORMANCE_MEASURE_INVALID_OPTIONS" });
    const until = end !== undefined ? _timeOf(end) : start !== undefined && duration !== undefined ? _timeOf(start) + duration : _clock.now();
    const since = start !== undefined ? _timeOf(start) : duration !== undefined ? until - duration : 0;
    return _add(new PerformanceMeasure(`${name}`, "measure", since, until - since, detail === undefined ? null : structuredClone(detail)));
  }
  clearMarks(name?: string): void { _clear("mark", name); }
  clearMeasures(name?: string): void { _clear("measure", name); }
  getEntries(): PerformanceEntry[] { return _sorted(_entries); }
  getEntriesByName(...args: [name: string, type?: string]): PerformanceEntry[] { return _sorted(_named(_entries, args)); }
  getEntriesByType(...args: [type: string]): PerformanceEntry[] { return _sorted(_typed(_entries, args)); }
  eventLoopUtilization(): object { return { idle: 0, active: 0, utilization: 0 }; }
  timerify<F extends (...args: unknown[]) => unknown>(f: F): F {
    validateFunction(f, "fn");
    const timed = function (this: unknown, ...args: unknown[]): unknown {
      const start = _clock.now(), done = (): void => { _add(new PerformanceEntry(f.name, "function", start, _clock.now() - start, args), false); };
      const value = new.target ? Reflect.construct(f, args, f) : f.apply(this, args);
      if (typeof (value as Promise<unknown> | undefined)?.finally === "function") return (value as Promise<unknown>).finally(done);
      done();
      return value;
    };
    Object.defineProperties(timed, { name: { value: `timerified ${f.name}`, configurable: true }, length: { value: f.length, configurable: true } });
    return timed as unknown as F;
  }
  toJSON(): object { return { nodeTiming: this.nodeTiming, timeOrigin: this.timeOrigin, eventLoopUtilization: this.eventLoopUtilization() }; }
}

export class PerformanceObserverEntryList {
  readonly #entries: PerformanceEntry[];
  constructor(entries: PerformanceEntry[]) { this.#entries = _sorted(entries); }
  getEntries(): PerformanceEntry[] { return this.#entries.slice(); }
  getEntriesByName(...args: [name: string, type?: string]): PerformanceEntry[] { return _named(this.#entries, args); }
  getEntriesByType(...args: [type: string]): PerformanceEntry[] { return _typed(this.#entries, args); }
}
export class PerformanceObserver {
  static get supportedEntryTypes(): string[] { return ["function", "mark", "measure"]; }
  readonly #callback: (list: PerformanceObserverEntryList, observer: PerformanceObserver) => void;
  readonly #types = new Set<string>();
  #taken: PerformanceEntry[] = [];
  #isWaiting = false;
  constructor(callback: (list: PerformanceObserverEntryList, observer: PerformanceObserver) => void) { validateFunction(callback, "callback"); this.#callback = callback; }
  observe(options: { entryTypes?: string[]; type?: string; buffered?: boolean }): void {
    validateObject(options, "options");
    if (options.entryTypes === undefined && options.type === undefined) throw Object.assign(new TypeError('The "options.entryTypes" or "options.type" argument must be specified'), { code: "ERR_MISSING_ARGS" });
    if (options.entryTypes) this.#types.clear();
    for (const type of options.entryTypes ?? [options.type!]) if (PerformanceObserver.supportedEntryTypes.includes(type)) this.#types.add(type);
    if (this.#types.size > 0) _observers.add(this);
    if (options.buffered) for (const entry of _entries) if (entry.entryType === options.type) this._take(entry);
  }
  disconnect(): void { _observers.delete(this); this.#types.clear(); this.#taken = []; }
  takeRecords(): PerformanceEntry[] { return this.#taken.splice(0); }
  _take(entry: PerformanceEntry): void {
    if (!this.#types.has(entry.entryType)) return;
    this.#taken.push(entry);
    if (this.#isWaiting) return;
    this.#isWaiting = true;
    setImmediate(() => {
      this.#isWaiting = false;
      if (this.#taken.length > 0) this.#callback(new PerformanceObserverEntryList(this.takeRecords()), this);
    });
  }
}
Object.defineProperty(PerformanceObserver.prototype, "_take", { enumerable: false });

for (const made of [Performance, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceObserver, PerformanceObserverEntryList]) {
  Object.defineProperty(made.prototype, Symbol.toStringTag, { value: made.name, configurable: true });
}

const _performance = new Performance();
export { _performance as performance };
export const { timerify, eventLoopUtilization } = _performance;
export const constants = {
  NODE_PERFORMANCE_GC_MAJOR: 4, NODE_PERFORMANCE_GC_MINOR: 1, NODE_PERFORMANCE_GC_INCREMENTAL: 8, NODE_PERFORMANCE_GC_WEAKCB: 16, NODE_PERFORMANCE_GC_FLAGS_NO: 0, NODE_PERFORMANCE_GC_FLAGS_CONSTRUCT_RETAINED: 2,
  NODE_PERFORMANCE_GC_FLAGS_FORCED: 4, NODE_PERFORMANCE_GC_FLAGS_SYNCHRONOUS_PHANTOM_PROCESSING: 8, NODE_PERFORMANCE_GC_FLAGS_ALL_AVAILABLE_GARBAGE: 16, NODE_PERFORMANCE_GC_FLAGS_ALL_EXTERNAL_MEMORY: 32, NODE_PERFORMANCE_GC_FLAGS_SCHEDULE_IDLE: 64,
};
export default { performance: _performance, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceObserver, PerformanceObserverEntryList, timerify, eventLoopUtilization, constants };
