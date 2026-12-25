/// Microtasks and clocks, and what the events of the web need of the runtime: the classes are in Blood,
/// pkg/bless/src/lib/events.blood.

/// Queues `fn` after the current work, before any timer or I/O.
const queueMicrotask = (fn: TimerFn): void => {
  if (typeof fn !== "function") throw new TypeError("queueMicrotask requires a function");
  Promise.resolve().then(() => fn());
};

/// What becomes of an error in a listener. Whoever dispatched the event does not hear of it.
let _listenerFailed = (error: unknown): void => { console.error("Uncaught in an event listener", error); };
const _eventsHost: { failed(error: unknown): void; setTimeout(run: () => void, ms: number): number; abortWords?: string } = {
  failed: (error) => _listenerFailed(error),
  setTimeout: (run, ms) => setTimeout(run, ms),
};
const { getHandler: _getHandler, setHandler: _setHandler, newMessage: _newMessage } = __ps_lib("events", undefined, _eventsHost) as {
  getHandler: (target: EventTarget, type: string) => unknown;
  setHandler: (target: EventTarget, type: string, value: unknown) => void;
  newMessage: (data: unknown, ports: unknown) => MessageEvent;
};

const _setTag = (proto: object, tag: string): void => {
  Object.defineProperty(proto, Symbol.toStringTag, { value: tag, enumerable: false, writable: true, configurable: true });
};

// As on Cloudflare, where nothing tells how long a program has been in memory.
const performance = {
  timeOrigin: 0,
  now() { return Date.now(); },
};
