// `node:events`: Node's own emitter, see internal/events.ts.
import * as made from "node:internal/events";

type Name = string | symbol;
// Any function: what a listener is given depends on the event.
type Listener = (...args: any[]) => unknown;

export interface EventEmitter {
  on(name: Name, listener: Listener): this;
  once(name: Name, listener: Listener): this;
  off(name: Name, listener: Listener): this;
  addListener(name: Name, listener: Listener): this;
  removeListener(name: Name, listener: Listener): this;
  removeAllListeners(name?: Name): this;
  prependListener(name: Name, listener: Listener): this;
  prependOnceListener(name: Name, listener: Listener): this;
  emit(name: Name, ...args: unknown[]): boolean;
  listeners(name: Name): Listener[];
  rawListeners(name: Name): Listener[];
  listenerCount(name: Name, listener?: Listener): number;
  eventNames(): Name[];
  getMaxListeners(): number;
  setMaxListeners(count: number): this;
}
export const EventEmitter = made.EventEmitter as unknown as {
  new (options?: { captureRejections?: boolean }): EventEmitter;
  (this: unknown, options?: { captureRejections?: boolean }): void;
  prototype: EventEmitter;
  listenerCount: (emitter: EventEmitter, name: Name) => number;
};

export const { listenerCount } = EventEmitter;
export const {
  EventEmitterAsyncResource, addAbortListener, captureRejectionSymbol, captureRejections, defaultMaxListeners, errorMonitor, getEventListeners,
  getMaxListeners, on, once, setMaxListeners, usingDomains,
} = made;
export default EventEmitter;
