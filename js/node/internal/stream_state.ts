// Node's stream runtime lives in Blood: pkg/bless/src/lib/node_*.blood.
import { Buffer } from "node:buffer";
import { EventEmitter } from "node:events";
import { fail } from "node:internal/codes";
import { type AnyFn } from "node:internal/errors";
import { nextTick } from "node:internal/next_tick";
import { StringDecoder } from "node:string_decoder";

export interface Done {
  (error?: Error | null, value?: unknown): void;
}
export interface Undo {
  (): void;
}
export interface ReadableState {
  objectMode: boolean;
  highWaterMark: number;
  buffer: unknown[];
  bufferIndex: number;
  length: number;
  pipes: NodeStream[];
  flowing: boolean | null;
  paused: boolean | null;
  ended: boolean;
  endScheduled: boolean;
  endEmitted: boolean;
  reading: boolean;
  constructed: boolean;
  sync: boolean;
  needReadable: boolean;
  emittedReadable: boolean;
  endPending: boolean;
  readableListening: boolean;
  dataListening: boolean;
  resumeScheduled: boolean;
  readingMore: boolean;
  dataEmitted: boolean;
  awaitDrainWriters: Set<NodeStream>;
  defaultEncoding: string;
  decoder: { write(chunk: unknown): string; end(): string; encoding: string } | null;
  encoding: string | null;
  emitClose: boolean;
  autoDestroy: boolean;
  destroyed: boolean;
  closed: boolean;
  closeEmitted: boolean;
  errored: Error | null;
  errorEmitted: boolean;
  readable?: boolean;
}
export interface Buffered {
  chunk: unknown;
  encoding: string;
  callback: Done;
}
export interface WritableState {
  objectMode: boolean;
  highWaterMark: number;
  buffered: Buffered[];
  bufferedIndex: number;
  length: number;
  writing: boolean;
  corked: number;
  sync: boolean;
  needDrain: boolean;
  ending: boolean;
  ended: boolean;
  finished: boolean;
  finalCalled: boolean;
  prefinished: boolean;
  bufferProcessing: boolean;
  expectsCallback: boolean;
  writeLength: number;
  writeCallback: Done | null;
  onwrite: Done;
  afterWrite: { count: number; callback: Done } | null;
  pendingcb: number;
  onFinished: Done[];
  decodeStrings: boolean;
  defaultEncoding: string;
  constructed: boolean;
  emitClose: boolean;
  autoDestroy: boolean;
  destroyed: boolean;
  closed: boolean;
  closeEmitted: boolean;
  errored: Error | null;
  errorEmitted: boolean;
  writable?: boolean;
  getBuffer(): Buffered[];
  readonly bufferedRequestCount: number;
}
export interface NodeStream extends EventEmitter {
  _readableState?: ReadableState;
  _writableState?: WritableState;
  _construct?(callback: Done): void;
  _destroy(error: Error | null, callback: Done): void;
  readable?: boolean;
  writable?: boolean;
  destroyed?: boolean;
  closed?: boolean;
  allowHalfOpen?: boolean;
  readableEnded?: boolean;
  readableObjectMode?: boolean;
  readableHighWaterMark?: number;
  writableEnded?: boolean;
  writableFinished?: boolean;
  writableObjectMode?: boolean;
  writableHighWaterMark?: number;
  writableNeedDrain?: boolean;
  writableLength?: number;
  destroy(error?: unknown, callback?: Done): this;
  pipe(to: NodeStream, options?: { end?: boolean }): NodeStream;
  read(size?: number): unknown;
  push(chunk: unknown, encoding?: string): boolean;
  pause(): this;
  resume(): this;
  write(chunk: unknown, encoding?: unknown, callback?: unknown): boolean;
  end(chunk?: unknown, encoding?: unknown, callback?: unknown): this;
}
export interface StreamOptions {
  highWaterMark?: number;
  objectMode?: boolean;
  emitClose?: boolean;
  autoDestroy?: boolean;
  signal?: AbortSignal;
  defaultEncoding?: string;
  construct?: unknown;
  destroy?: unknown;
}

// Ensure `node:events` has installed `EventEmitter` before opening `node_streams`.
void EventEmitter;
export const nativeStreams = __ps_lib("node_streams", fail, { nextTick, Buffer, StringDecoder }) as Record<string, unknown>;

export const nop = nativeStreams.nop as () => void;
export const AbortError = nativeStreams.AbortError as new (message?: string, options?: ErrorOptions) => Error & { code: string };
export const prematureClose = nativeStreams.prematureClose as () => Error;
export const streamDestroyed = nativeStreams.streamDestroyed as (what: string) => Error;
export const multipleCallback = nativeStreams.multipleCallback as () => Error;
export const nullValues = nativeStreams.nullValues as () => Error;
export const invalidReturn = nativeStreams.invalidReturn as (expected: string, name: string) => Error;
export const bothErrors = nativeStreams.bothErrors as (inner: unknown, outer: unknown) => Error;
export const onlyOnce = nativeStreams.onlyOnce as (fn: AnyFn) => AnyFn;
export const isReadableNode = nativeStreams.isReadableNode as (value: unknown, strict?: boolean) => value is NodeStream;
export const isWritableNode = nativeStreams.isWritableNode as (value: unknown) => value is NodeStream;
export const isDuplexNode = nativeStreams.isDuplexNode as (value: unknown) => value is NodeStream;
export const isNodeStream = nativeStreams.isNodeStream as (value: unknown) => value is NodeStream;
export const isReadableStream = nativeStreams.isReadableStream as (value: unknown) => value is ReadableStream;
export const isWritableStream = nativeStreams.isWritableStream as (value: unknown) => value is WritableStream;
export const isTransformStream = nativeStreams.isTransformStream as (value: unknown) => value is TransformStream;
export const isWebStream = nativeStreams.isWebStream as (value: unknown) => boolean;
export const isIterable = nativeStreams.isIterable as (value: unknown, kind?: "async" | "sync") => boolean;
export const isDestroyed = nativeStreams.isDestroyed as (stream: unknown) => boolean | null;
export const isReadableFinished = nativeStreams.isReadableFinished as (stream: unknown, strict?: boolean) => boolean | null;
export const isWritableFinished = nativeStreams.isWritableFinished as (stream: unknown, strict?: boolean) => boolean | null;
export const isReadable = nativeStreams.isReadable as (stream: unknown) => boolean | null;
export const isWritable = nativeStreams.isWritable as (stream: unknown) => boolean | null;
export const isClosed = nativeStreams.isClosed as (stream: NodeStream) => boolean | null;
export const willEmitClose = nativeStreams.willEmitClose as (stream: NodeStream) => boolean;
export const erroredWith = nativeStreams.erroredWith as (stream: NodeStream) => Error | null;
export const isDisturbed = nativeStreams.isDisturbed as (stream: unknown) => boolean;
export const isErrored = nativeStreams.isErrored as (stream: unknown) => boolean;
export const getDefaultHighWaterMark = nativeStreams.getDefaultHighWaterMark as (objectMode?: boolean) => number;
export const setDefaultHighWaterMark = nativeStreams.setDefaultHighWaterMark as (objectMode: boolean, value: unknown) => void;
export const highWaterMarkOf = nativeStreams.highWaterMarkOf as (objectMode: boolean, options: StreamOptions | undefined, name: string, isDuplex: boolean) => number;
export const destroy = nativeStreams.destroy as (this: NodeStream, error?: unknown, callback?: Done) => NodeStream;
export const undestroy = nativeStreams.undestroy as (this: NodeStream) => void;
export const errorOrDestroy = nativeStreams.errorOrDestroy as (stream: NodeStream, error: unknown, sync?: boolean) => void;
export const construct = nativeStreams.construct as (stream: NodeStream, then: AnyFn) => void;
export const destroyer = nativeStreams.destroyer as (stream: unknown, error?: unknown) => void;
export const setWebConverters = nativeStreams.setWebConverters as (converters: Record<string, unknown>) => void;
export const validateSignal = nativeStreams.validateSignal as (signal: unknown, name: string) => void;
