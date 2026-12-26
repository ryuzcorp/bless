// `node:readline`. Implementation: pkg/bless/src/lib/readline.blood.
import { EventEmitter } from "node:events";
import { Duplex, Writable } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import { clearTimeout, setTimeout } from "node:timers";

type Any = (...args: never[]) => unknown;
interface ReadlineModule extends Record<string, unknown> {
  Interface: new (...args: unknown[]) => EventEmitter & AsyncIterable<string>;
  createInterface: (...args: unknown[]) => EventEmitter & AsyncIterable<string>;
  clearLine: (stream: unknown, dir: number, callback?: Any) => boolean;
  clearScreenDown: (stream: unknown, callback?: Any) => boolean;
  cursorTo: (stream: unknown, x: number, y?: number | Any, callback?: Any) => boolean;
  moveCursor: (stream: unknown, dx: number, dy: number, callback?: Any) => boolean;
  emitKeypressEvents: (stream: unknown, iface?: unknown) => void;
  promises: Record<string, unknown>;
}
const _rl = __ps_lib("node/readline", undefined, {
  EventEmitter,
  Duplex,
  Writable,
  StringDecoder,
  startTimer: (run: () => void, ms: number) => setTimeout(run, ms).unref(),
  stopTimer: clearTimeout,
}) as unknown as ReadlineModule;
export const { Interface, createInterface, clearLine, clearScreenDown, cursorTo, moveCursor, emitKeypressEvents, promises } = _rl;
export default _rl;
