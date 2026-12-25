// What `node:worker_threads` stands on. A worker is a process of its own, which takes as long to start as a thread of Node
// does. So nothing is shared: there are only messages, and ports that lead to the other process.
import { StringDecoder } from "node:string_decoder";
import { loader } from "node:internal/command";
import { Pipe } from "node:internal/pipe";
import { setImmediate } from "node:timers";

const { ports: { stateOf, newState, newPort, pass, prototype, setTurn } } = loader;
declare const process: { env: Record<string, string | undefined>; emit: (name: string, ...args: unknown[]) => void };
type Listener = (...args: unknown[]) => void;

// ---------------------------------------------------------------------------
// The ports of Node, which are emitters as well
// ---------------------------------------------------------------------------

interface Awaited { listeners: number; isRef: boolean }
const _awaited = new WeakMap<MessagePort, Awaited>();
const _awaitedOf = (port: MessagePort): Awaited => {
  let known = _awaited.get(port);
  if (!known) _awaited.set(port, known = { listeners: 0, isRef: true });
  return known;
};
/// The link that the other end of a port leads through.
const _links = new WeakMap<PortState, Link>();
const _count = (port: MessagePort, change: (known: Awaited) => void): void => {
  const known = _awaitedOf(port);
  change(known);
  const { peer } = stateOf(port);
  if (peer) _links.get(peer)?.hold(peer, known.isRef && known.listeners > 0);
};

const { addEventListener, removeEventListener, close } = prototype;
const _heard = Object.getOwnPropertyDescriptor(prototype, "onmessage")!;
const _wrapped = new WeakMap<MessagePort, Map<string, Map<Listener, Listener>>>();
const _wrappedOf = (port: MessagePort, name: string): Map<Listener, Listener> => {
  let names = _wrapped.get(port);
  if (!names) _wrapped.set(port, names = new Map());
  let known = names.get(name);
  if (!known) names.set(name, known = new Map());
  return known;
};
const _listen = (port: MessagePort, name: string, listener: Listener, isOnce: boolean): MessagePort => {
  const run = (event: { data?: unknown }): void => {
    if (isOnce) port.off(name, listener);
    Reflect.apply(listener, port, name === "message" || name === "messageerror" ? [event.data] : []);
  };
  const known = _wrappedOf(port, name);
  if (known.has(listener)) return port;
  known.set(listener, run as Listener);
  port.addEventListener(name, run as never);
  return port;
};
/// Both ends hear that a port has closed, each once.
const _closed = new WeakSet<PortState>();
const _tellClosed = (state: PortState): void => {
  if (_closed.has(state)) return;
  _closed.add(state);
  state.peer = null;
  setImmediate(() => { state.port?.dispatchEvent(new Event("close")); });
};

interface NodePort {
  on: (name: string, listener: Listener) => MessagePort; once: (name: string, listener: Listener) => MessagePort; off: (name: string, listener: Listener) => MessagePort;
  addListener: NodePort["on"]; removeListener: NodePort["off"]; removeAllListeners: (name?: string) => MessagePort;
  emit: (name: string, value?: unknown) => boolean; listenerCount: (name: string) => number; eventNames: () => string[];
  ref: () => void; unref: () => void; hasRef: () => boolean;
}
declare global { interface MessagePort extends NodePort {} }

Object.defineProperties(prototype, Object.getOwnPropertyDescriptors({
  addEventListener(this: MessagePort, name: string, listener: never, options: never) {
    addEventListener.call(this, name, listener, options);
    if (name === "message") { _count(this, (known) => { known.listeners++; }); this.start(); }
  },
  removeEventListener(this: MessagePort, name: string, listener: never, options: never) {
    removeEventListener.call(this, name, listener, options);
    if (name === "message") _count(this, (known) => { known.listeners = Math.max(0, known.listeners - 1); });
  },
  get onmessage(): unknown { return _heard.get!.call(this); },
  set onmessage(listener: unknown) {
    const port = this as unknown as MessagePort, before = _heard.get!.call(port) ? 1 : 0;
    _heard.set!.call(port, listener);
    _count(port, (known) => { known.listeners += (_heard.get!.call(port) ? 1 : 0) - before; });
  },
  close(this: MessagePort, done?: Listener) {
    if (typeof done === "function") this.once("close", done);
    const state = stateOf(this), { peer } = state;
    close.call(this);
    _tellClosed(state);
    if (!peer) return;
    if (peer.send) _links.get(peer)?.leave(peer); else _tellClosed(peer);
  },
  on(this: MessagePort, name: string, listener: Listener) { return _listen(this, name, listener, false); },
  once(this: MessagePort, name: string, listener: Listener) { return _listen(this, name, listener, true); },
  off(this: MessagePort, name: string, listener: Listener) {
    const known = _wrappedOf(this, name), run = known.get(listener);
    if (run) { known.delete(listener); this.removeEventListener(name, run as never); }
    return this;
  },
  removeAllListeners(this: MessagePort, name?: string) {
    for (const one of name === undefined ? this.eventNames() : [name]) for (const listener of [..._wrappedOf(this, one).keys()]) this.off(one, listener);
    return this;
  },
  emit(this: MessagePort, name: string, value?: unknown) {
    const isHeard = this.listenerCount(name) > 0;
    this.dispatchEvent(name === "message" ? new MessageEvent(name, { data: value }) : new Event(name));
    return isHeard;
  },
  listenerCount(this: MessagePort, name: string) { return _wrappedOf(this, name).size; },
  eventNames(this: MessagePort) { return [..._wrapped.get(this)?.entries() ?? []].filter(([, { size }]) => size > 0).map(([name]) => name); },
  ref(this: MessagePort) { _count(this, (known) => { known.isRef = true; }); },
  unref(this: MessagePort) { _count(this, (known) => { known.isRef = false; }); },
  hasRef(this: MessagePort) { const { listeners, isRef } = _awaitedOf(this); return isRef && listeners > 0; },
}));
for (const [name, as] of [["addListener", "on"], ["removeListener", "off"]] as const) Object.defineProperty(prototype, name, { value: prototype[as], writable: true, configurable: true });
for (const name of Object.keys(prototype)) if (!["postMessage", "start", "close", "onmessage"].includes(name)) Object.defineProperty(prototype, name, { enumerable: false });
setTurn((run) => { setImmediate(run); });

// ---------------------------------------------------------------------------
// The connection between two processes
// ---------------------------------------------------------------------------

export type Said = { type: string } & Record<string, unknown>;

/// Carries the messages of any number of ports, each in a line that begins with the number of its port. 0 is what the two
/// ends say to each other, and 1 is the port of the worker itself.
export class Link {
  readonly #pipe: Pipe;
  /// The ends that stand for one in the other process.
  readonly #bridges = new Map<number, PortState>();
  readonly #held = new Set<PortState>();
  readonly #decoder = new StringDecoder("utf8");
  readonly #waiting: Uint8Array[] = [];
  #left = "";
  /// The two ends number their ports so that they never meet.
  #next: number;
  onsaid: (said: Said) => void = () => {};
  onend: () => void = () => {};
  constructor(pipe: Pipe, isWorker: boolean) {
    this.#pipe = pipe;
    this.#next = isWorker ? 3 : 2;
    pipe.unref();
  }
  /// Begins to listen.
  start(): void {
    this.#pipe.onreadable = () => { this.pump(); };
    this.#pipe.update();
  }
  /// Takes what is there now. False at the end.
  pump(): boolean {
    const bytes = this.#pipe.fd < 0 ? null : this.#pipe.read();
    if (bytes === null) return true;
    if (bytes.length === 0) {
      this.#pipe.close();
      for (const { peer } of this.#bridges.values()) if (peer) _tellClosed(peer);
      this.onend();
      return false;
    }
    const lines = (this.#left + this.#decoder.write(bytes as never)).split("\n");
    this.#left = lines.pop()!;
    for (const line of lines) this.#receive(line);
    return true;
  }
  #receive(line: string): void {
    const space = line.indexOf(" "), id = Number(line.slice(0, space));
    const ports: MessagePort[] = [];
    const data = loader.decode(line.slice(space + 1), (node) => {
      if (node.$ !== "port") return undefined;
      const port = this.port((node as { id: number }).id);
      ports.push(port);
      return port;
    });
    if (id === 0) {
      const said = data as Said, bridge = said.type === "closed" ? this.#bridges.get(said.id as number) : undefined;
      if (!bridge) { this.onsaid(said); return; }
      this.#bridges.delete(said.id as number);
      this.#held.delete(bridge);
      if (bridge.peer) _tellClosed(bridge.peer);
      return;
    }
    const to = this.#bridges.get(id)?.peer;
    if (to) pass(to, { data, ports });
  }
  say(said: Said, ports: MessagePort[] = []): void { this.#send(0, { data: said, ports }); }
  #send(id: number, { data, ports }: Message): void {
    const ids = new Map(ports.map((port) => [port as object, this.#take(port)]));
    const text = loader.encode(data, (v) => ids.has(v) ? { $: "port", id: ids.get(v) } as { $: string } : undefined);
    this.#waiting.push(Buffer.from(`${id} ${text}\n`));
    if (this.#waiting.length === 1) this.#flush();
    // The other process knows the ports now, so what they had already can follow.
    for (const own of ids.values()) {
      const state = this.#bridges.get(own)!;
      for (const message of state.waiting.splice(0)) state.send!(message);
    }
  }
  #flush(): void {
    const pipe = this.#pipe;
    while (this.#waiting.length > 0) {
      let count: number;
      // Nobody is there any more.
      try { count = pipe.fd < 0 ? this.#waiting[0].length : pipe.write(this.#waiting[0]); } catch { count = this.#waiting[0].length; }
      if (count < this.#waiting[0].length) {
        this.#waiting[0] = this.#waiting[0].subarray(count);
        pipe.onwritable = () => { this.#flush(); };
        pipe.update();
        return;
      }
      this.#waiting.shift();
    }
    if (pipe.onwritable) { pipe.onwritable = null; pipe.update(); }
  }
  #bridge(id: number, state: PortState): void {
    this.#bridges.set(id, state);
    _links.set(state, this);
    state.send = (message) => { this.#send(id, message); };
  }
  /// The other end of a port that has moved to the other process.
  #take(port: MessagePort): number {
    const id = this.#next, state = stateOf(port);
    this.#next += 2;
    state.port = null;
    this.#bridge(id, state);
    return id;
  }
  /// A port here for the one with this number there.
  port(id: number): MessagePort {
    const here = newState(), there = newState();
    here.peer = there;
    there.peer = here;
    this.#bridge(id, there);
    return newPort(here);
  }
  /// Whether the program waits for what comes in.
  hold(bridge: PortState, isHeld: boolean): void {
    if (isHeld) this.#held.add(bridge); else this.#held.delete(bridge);
    if (this.#held.size > 0) this.#pipe.ref(); else this.#pipe.unref();
  }
  leave(bridge: PortState): void {
    this.hold(bridge, false);
    for (const [id, one] of this.#bridges) if (one === bridge) { this.#bridges.delete(id); this.say({ type: "closed", id }); }
  }
  /// Waits for one more thing that is said.
  wait(): void {
    __bless_process(null, "waitFor", [[this.#pipe.fd, false]], 0);
    this.pump();
  }
  /// Takes everything that has arrived.
  drain(): void {
    while (this.#pipe.fd >= 0 && (__bless_process(null, "waitFor", [[this.#pipe.fd, false]], 0, 0) as number[]).length > 0 && this.pump());
  }
}
declare const Buffer: { from: (text: string) => Uint8Array };

/// The next message of a port, without waiting for its turn.
export const takeMessage = (port: MessagePort): { message: unknown } | undefined => {
  const state = stateOf(port);
  if (state.peer) _links.get(state.peer)?.drain();
  const next = state.waiting.shift();
  return next && { message: next.data };
};

// ---------------------------------------------------------------------------
// `BroadcastChannel`: every process passes on what it hears to all the others that it knows
// ---------------------------------------------------------------------------

const _around = new Set<Link>();
const _channels = new Map<string, Set<BroadcastChannel>>();
export const join = (link: Link): void => { _around.add(link); };
export const part = (link: Link): void => { _around.delete(link); };
export const cast = (name: string, data: unknown, from: Link | BroadcastChannel): void => {
  for (const link of _around) if (link !== from) link.say({ type: "cast", name, data });
  for (const channel of _channels.get(name) ?? []) if (channel !== from) setImmediate(() => { channel.hear(data); });
};

export class BroadcastChannel extends EventTarget {
  readonly name: string;
  /// Called by the dispatching.
  onmessage: ((event: Event) => void) | null = null;
  onmessageerror = null;
  #isClosed = false;
  constructor(name: unknown) {
    if (arguments.length === 0) throw Object.assign(new TypeError("The \"name\" argument must be specified"), { code: "ERR_MISSING_ARGS" });
    super();
    this.name = `${name}`;
    const all = _channels.get(this.name) ?? new Set();
    _channels.set(this.name, all.add(this));
  }
  hear(data: unknown): void {
    if (this.#isClosed) return;
    this.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
  }
  postMessage(message: unknown): void {
    if (arguments.length === 0) throw Object.assign(new TypeError("The \"message\" argument must be specified"), { code: "ERR_MISSING_ARGS" });
    if (this.#isClosed) throw new DOMException("BroadcastChannel is closed.", "InvalidStateError");
    cast(this.name, structuredClone(message), this);
  }
  close(): void { this.#isClosed = true; _channels.get(this.name)?.delete(this); }
  ref(): this { return this; }
  unref(): this { return this; }
}

// ---------------------------------------------------------------------------
// Where this process stands
// ---------------------------------------------------------------------------

export interface Beginning { file: string; code?: string; argv: string[]; workerData: unknown; id: number; name: string; pid: number; shared: Map<unknown, unknown> }
export const here = {
  link: null as Link | null, port: null as MessagePort | null, workerData: null as unknown, id: 0, name: "", shared: new Map<unknown, unknown>(),
};

/// Called before anything else in a process that is a worker: hears from the parent what it is to do.
export const begin = (fd: number): Beginning => {
  __bless_process(null, "endWithParent");
  const link = new Link(new Pipe(fd), true);
  const port = link.port(1);
  let beginning: Beginning | undefined;
  link.onsaid = (said) => {
    if (said.type === "start") beginning = said as unknown as Beginning;
    else if (said.type === "cast") cast(said.name as string, said.data, link);
  };
  link.onend = () => { __bless_system("exit", 1); };
  while (!beginning) link.wait();
  join(link);
  link.start();
  Object.assign(here, { link, port, workerData: beginning.workerData, id: beginning.id, name: beginning.name, shared: beginning.shared });
  link.say({ type: "online" });
  return beginning;
};
/// What ends a worker is an event for its parent.
export const fail = (error: unknown): void => {
  const stack = error instanceof Error ? String(error.stack) : undefined;
  try { here.link!.say({ type: "error", error, stack }); } catch {
    here.link!.say({ type: "error", error: new Error(error instanceof Error ? error.message : String(error)), stack });
  }
};
