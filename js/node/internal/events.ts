// `node:events`, implemented in Blood: pkg/bless/src/lib/emitter.blood.
import { AsyncResource } from "node:async_hooks";
import { nextTick } from "node:internal/next_tick";

interface Disposable { [Symbol.dispose](): void }
interface EmitterModule {
  EventEmitter: unknown;
  EventEmitterAsyncResource: unknown;
  defaultMaxListeners: number;
  addAbortListener: (signal: unknown, listener: () => void) => Disposable;
  getEventListeners: (emitterOrTarget: unknown, type: string | symbol) => unknown[];
  getMaxListeners: (emitterOrTarget: unknown) => number;
  on: unknown;
  once: unknown;
  captureRejectionSymbol: symbol;
  captureRejections: boolean;
  errorMonitor: symbol;
  setMaxListeners: (n?: number, ...eventTargets: unknown[]) => void;
  usingDomains: boolean;
}

const made = __ps_lib("emitter", undefined, { AsyncResource, nextTick }) as EmitterModule;

export const {
  EventEmitter, EventEmitterAsyncResource, defaultMaxListeners, addAbortListener, getEventListeners, getMaxListeners, on, once,
  captureRejectionSymbol, captureRejections, errorMonitor, setMaxListeners, usingDomains,
} = made;
export default EventEmitter;
