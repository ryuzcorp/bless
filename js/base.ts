// Compatibility flags and date enabled for this app (`pkg/config` populates these via `_start`).
const _flags = new Set<string>();
let _compatDate = "";

// Console, randomness and timers: the globals that need the cell process.

const _show = (v: unknown): string => {
  if (typeof v === "string") return v;
  if (v instanceof Error) return v.stack || String(v);
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
};
const _print = (level: string) => (...args: unknown[]): void => { __bless_log(level, args.map(_show).join(" ")); };
const _consoleCounts = new Map<string, number>();
const _consoleTimers = new Map<string, number>();
const _noop = (): void => {};
const console = {
  log: _print("log"),
  info: _print("info"),
  debug: _print("debug"),
  warn: _print("warn"),
  error: _print("error"),
  assert(condition?: unknown, ...args: unknown[]): void {
    if (!condition) _print("error")("Assertion failed:", ...args);
  },
  clear: _noop,
  count(label?: unknown): void {
    const k = label === undefined ? "default" : String(label);
    const n = (_consoleCounts.get(k) ?? 0) + 1;
    _consoleCounts.set(k, n);
    _print("log")(`${k}: ${n}`);
  },
  countReset(label?: unknown): void {
    const k = label === undefined ? "default" : String(label);
    _consoleCounts.delete(k);
  },
  dir: _print("log"),
  dirxml: _print("log"),
  group: _print("log"),
  groupCollapsed: _print("log"),
  groupEnd: _noop,
  table: _print("log"),
  time(label?: unknown): void {
    const k = label === undefined ? "default" : String(label);
    _consoleTimers.set(k, Date.now());
  },
  timeEnd(label?: unknown): void {
    const k = label === undefined ? "default" : String(label);
    const start = _consoleTimers.get(k);
    if (start !== undefined) {
      _consoleTimers.delete(k);
      _print("log")(`${k}: ${Date.now() - start}ms`);
    }
  },
  timeLog(label?: unknown, ...args: unknown[]): void {
    const k = label === undefined ? "default" : String(label);
    const start = _consoleTimers.get(k);
    if (start !== undefined) _print("log")(`${k}: ${Date.now() - start}ms`, ...args);
  },
  trace: _print("log"),
};
const reportError = (error: unknown): void => { console.error(error); };

const _utf8 = (data: string | Uint8Array): Uint8Array => typeof data === "string" ? new TextEncoder().encode(data) : data;
// The bytes of an ArrayBuffer or of a view of one. They are shared, not copied.
const _view = (data: ArrayBuffer | ArrayBufferView): Uint8Array => {
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  throw new TypeError("Expected an ArrayBuffer or a view of one");
};
const _join = (pieces: (Uint8Array | number[])[]): Uint8Array => {
  const all = new Uint8Array(pieces.reduce((length, piece) => length + piece.length, 0));
  let at = 0;
  for (const piece of pieces) { all.set(piece, at); at += piece.length; }
  return all;
};

type TimerFn = (...args: unknown[]) => void;

type StartTimer = (run: TimerFn, delay?: number, ...args: unknown[]) => number;
/// `ref` says whether a timer keeps the program running, where one ends when it has nothing left to do.
const _timerHost: { timer: typeof __bless_timer; ref?: (id: number, isAwaited: boolean) => void } = { timer: __bless_timer };
const { setTimeout, setInterval, clearTimeout, clearInterval, fire: _fireTimer } = __ps_lib("timers", undefined, _timerHost) as { setTimeout: StartTimer; setInterval: StartTimer; clearTimeout(id: number): void; clearInterval(id: number): void; fire(timer: Record<string, unknown>): void };
const scheduler = { wait: (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve as TimerFn, ms); }) };
