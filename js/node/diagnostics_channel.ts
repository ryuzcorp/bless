// `node:diagnostics_channel`: named channels and tracing channels in Blood: pkg/bless/src/lib/diagnostics_channel.blood.
export type ChannelListener = (message: unknown, name: string | symbol) => void;
interface TracingHandlers {
  start?: ChannelListener; end?: ChannelListener; asyncStart?: ChannelListener;
  asyncEnd?: ChannelListener; error?: ChannelListener;
}
export interface Channel {
  name: string | symbol;
  readonly hasSubscribers: boolean;
  subscribe(listener: ChannelListener): void;
  unsubscribe(listener: ChannelListener): void;
  publish(message: unknown): void;
  bindStore(store: unknown, transform?: unknown): void;
  unbindStore(store: unknown, transform?: unknown): void;
  runStores(context: unknown, fn: (...args: never[]) => unknown, ...args: never[]): unknown;
}
export interface TracingChannel {
  readonly start: Channel; readonly end: Channel; readonly asyncStart: Channel;
  readonly asyncEnd: Channel; readonly error: Channel; readonly hasSubscribers: boolean;
  subscribe(handlers: TracingHandlers): void;
  unsubscribe(handlers: TracingHandlers): void;
  traceSync<Fn extends (...args: never[]) => unknown>(fn: Fn, context?: Record<string, unknown>, thisArg?: unknown, ...args: never[]): ReturnType<Fn>;
  tracePromise<Fn extends (...args: never[]) => Promise<unknown>>(fn: Fn, context?: Record<string, unknown>, thisArg?: unknown, ...args: never[]): ReturnType<Fn>;
  traceCallback<Fn extends (...args: unknown[]) => unknown>(fn: Fn, position?: number, context?: Record<string, unknown>, thisArg?: unknown, ...args: unknown[]): ReturnType<Fn>;
}
interface Native {
  Channel: new (name: string | symbol) => Channel;
  TracingChannel: new (name: string | symbol) => TracingChannel;
  channel: (name: string | symbol) => Channel;
  hasSubscribers: (name: string | symbol) => boolean;
  subscribe: (name: string | symbol, listener: ChannelListener) => void;
  unsubscribe: (name: string | symbol, listener: ChannelListener) => void;
  tracingChannel: (name: string | symbol) => TracingChannel;
}
const native = __ps_lib("diagnostics_channel") as Native;
export const { Channel, TracingChannel, channel, hasSubscribers, subscribe, unsubscribe, tracingChannel } = native;
export default { Channel, channel, hasSubscribers, subscribe, unsubscribe, tracingChannel };
