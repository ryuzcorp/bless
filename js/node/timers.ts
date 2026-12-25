// `node:timers`. Implementation: pkg/bless/src/lib/timers.blood.
import "node:internal/errors";

export interface TimerOptions { signal?: AbortSignal; ref?: boolean }
export interface Timeout {
  ref(): this; unref(): this; hasRef(): boolean; refresh(): this; close(): this;
  [Symbol.toPrimitive](): number; [Symbol.dispose](): void;
}
export interface Immediate { ref(): this; unref(): this; hasRef(): boolean; [Symbol.dispose](): void }
type Start = (run: (...args: never[]) => unknown, delay?: unknown, ...args: unknown[]) => Timeout;
interface Timers {
  setTimeout: Start; setInterval: Start;
  setImmediate(run: (...args: never[]) => unknown, ...args: unknown[]): Immediate;
  clearTimeout(timer: unknown): void; clearInterval(timer: unknown): void; clearImmediate(timer: unknown): void;
  readonly promises: {
    setTimeout(delay?: number, value?: unknown, options?: TimerOptions): Promise<unknown>;
    setImmediate(value?: unknown, options?: TimerOptions): Promise<unknown>;
    setInterval(delay?: number, value?: unknown, options?: TimerOptions): AsyncIterableIterator<unknown>;
    scheduler: { wait(delay: number, options?: TimerOptions): Promise<void>; yield(): Promise<void> };
  };
}
const timers = __ps_lib("node/timers", undefined, {
  warn: (text: string, name: string) => { (globalThis as { process?: { emitWarning?: (text: string, name: string) => void } }).process?.emitWarning?.(text, name); },
}) as Timers;
export const { setTimeout, clearTimeout, setImmediate, clearImmediate, setInterval, clearInterval, promises } = timers;
export default timers;
