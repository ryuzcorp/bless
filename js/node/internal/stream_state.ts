// Node's stream runtime lives in Blood: pkg/bless/src/lib/node_*.blood.
import { Buffer } from "node:buffer";
import { EventEmitter } from "node:events";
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
export const nativeStreams = __ps_lib("node_streams", undefined, { nextTick, Buffer, StringDecoder }) as Record<string, unknown>;

export const AbortError = nativeStreams.AbortError as new (message?: string, options?: ErrorOptions) => Error & { code: string };
export const isDestroyed = nativeStreams.isDestroyed as (stream: unknown) => boolean | null;
export const isReadable = nativeStreams.isReadable as (stream: unknown) => boolean | null;
export const isWritable = nativeStreams.isWritable as (stream: unknown) => boolean | null;
export const isDisturbed = nativeStreams.isDisturbed as (stream: unknown) => boolean;
export const isErrored = nativeStreams.isErrored as (stream: unknown) => boolean;
export const getDefaultHighWaterMark = nativeStreams.getDefaultHighWaterMark as (objectMode?: boolean) => number;
export const setDefaultHighWaterMark = nativeStreams.setDefaultHighWaterMark as (objectMode: boolean, value: unknown) => void;
export const destroy = nativeStreams.destroy as (this: NodeStream, error?: unknown, callback?: Done) => NodeStream;
export const construct = nativeStreams.construct as (stream: NodeStream, then: unknown) => void;
export const destroyer = nativeStreams.destroyer as (stream: unknown, error?: unknown) => void;
export const validateSignal = nativeStreams.validateSignal as (signal: unknown, name: string) => void;
