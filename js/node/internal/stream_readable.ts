// `Stream` and `Readable`, implemented in Blood: pkg/bless/src/lib/node_readable.blood.
import { type AnyFn } from "node:internal/errors";
import { nativeStreams, type NodeStream, type ReadableState, type StreamOptions } from "node:internal/stream_state";

export interface ReadableOptions extends StreamOptions {
  readableHighWaterMark?: number;
  readableObjectMode?: boolean;
  encoding?: string;
  read?: unknown;
}
export interface LegacyConstructor {
  new (options?: unknown): NodeStream;
  (options?: unknown): void;
  prototype: NodeStream;
}
export interface Readable extends NodeStream {
  _readableState: ReadableState;
  _read(size: number): void;
}
export interface ReadableConstructor {
  new (options?: ReadableOptions): Readable;
  (options?: ReadableOptions): Readable;
  prototype: Readable;
  from(iterable: unknown, options?: ReadableOptions): Readable;
  wrap(source: NodeStream, options?: ReadableOptions): Readable;
}

export const Stream = nativeStreams.Stream as LegacyConstructor;
export const Readable = nativeStreams.Readable as ReadableConstructor;
export const makeReadableState = nativeStreams.makeReadableState as (options: ReadableOptions | undefined, isDuplex: boolean) => ReadableState;
export const takeMethods = nativeStreams.takeMethods as (stream: NodeStream, options: object | undefined, names: string[]) => void;
export const startStream = nativeStreams.startStream as (stream: NodeStream, options: StreamOptions | undefined, onConstructed: AnyFn) => void;
export const readableConstructed = nativeStreams.readableConstructed as (stream: Readable) => void;
export const disposeStream = nativeStreams.disposeStream as (stream: NodeStream, isOver: boolean) => Promise<void>;
export const fromIterable = nativeStreams.fromIterable as (Made: ReadableConstructor, iterable: unknown, options?: object) => Readable;
