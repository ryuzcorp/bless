// Compatibility flags and date enabled for this app (`pkg/config` populates these via `_start`).
const _flags = new Set<string>();
let _compatDate = "";

// Console, randomness and timers: the globals that need the cell process.

const console = __ps_lib("base/console", undefined, __bless_log) as {
  log(...args: unknown[]): void; info(...args: unknown[]): void; debug(...args: unknown[]): void;
  warn(...args: unknown[]): void; error(...args: unknown[]): void; assert(condition?: unknown, ...args: unknown[]): void;
  clear(): void; count(label?: unknown): void; countReset(label?: unknown): void;
  dir(...args: unknown[]): void; dirxml(...args: unknown[]): void; group(...args: unknown[]): void;
  groupCollapsed(...args: unknown[]): void; groupEnd(): void; table(...args: unknown[]): void;
  time(label?: unknown): void; timeEnd(label?: unknown): void; timeLog(label?: unknown, ...args: unknown[]): void;
  trace(...args: unknown[]): void;
};
const reportError = (error: unknown): void => { console.error(error); };

const _utf8 = (data: string | Uint8Array): Uint8Array => typeof data === "string" ? new TextEncoder().encode(data) : data;
/// The bytes of an ArrayBuffer or of a view of one, shared and not copied.
const _view = __ps_lib("bytes") as unknown as (data: ArrayBuffer | ArrayBufferView) => Uint8Array;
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
