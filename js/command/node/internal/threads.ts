// `node:internal/threads`: implemented in Blood (pkg/bless/src/lib/threads.blood).
import { host } from "node:internal/network";

type Listener = (...args: unknown[]) => void;
interface NodePort {
  on: (name: string, listener: Listener) => MessagePort; once: (name: string, listener: Listener) => MessagePort; off: (name: string, listener: Listener) => MessagePort;
  addListener: NodePort["on"]; removeListener: NodePort["off"]; removeAllListeners: (name?: string) => MessagePort;
  emit: (name: string, value?: unknown) => boolean; listenerCount: (name: string) => number; eventNames: () => string[];
  ref: () => void; unref: () => void; hasRef: () => boolean;
}
declare global { interface MessagePort extends NodePort {} }

export type Said = { type: string } & Record<string, unknown>;
export interface Beginning { file: string; code?: string; argv: string[]; workerData: unknown; id: number; name: string; pid: number; began: number; shared: Map<unknown, unknown> }
export interface NativeLink {
  onsaid: (said: Said) => void;
  onend: () => void;
  start(): void;
  pump(): boolean;
  say(said: Said, ports?: MessagePort[]): void;
  port(id: number): MessagePort;
  hold(bridge: unknown, isHeld: boolean): void;
  leave(bridge: unknown): void;
  wait(): void;
  drain(): void;
}
export interface NativeBroadcastChannel extends EventTarget {
  readonly name: string;
  onmessage: ((event: Event) => void) | null;
  onmessageerror: unknown;
  hear(data: unknown): void;
  postMessage(message: unknown): void;
  close(): void;
  ref(): this;
  unref(): this;
}
interface Native {
  Link: new (fd: number | { fd: number }, isWorker: boolean) => NativeLink;
  BroadcastChannel: new (name: unknown) => NativeBroadcastChannel;
  here: { link: NativeLink | null; port: MessagePort | null; workerData: unknown; id: number; name: string; shared: Map<unknown, unknown> };
  takeMessage: (port: MessagePort) => { message: unknown } | undefined;
  join: (link: NativeLink) => void;
  part: (link: NativeLink) => void;
  cast: (name: string, data: unknown, from: NativeLink | NativeBroadcastChannel) => void;
  begin: (fd: number) => Beginning;
  fail: (error: unknown) => void;
}

export const { Link, BroadcastChannel, here, takeMessage, join, part, cast, begin, fail } = __ps_lib("node/internal/threads", undefined, host) as Native;
