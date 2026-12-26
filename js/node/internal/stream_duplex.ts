// `Duplex`, `Transform`, `PassThrough` and helpers, implemented in Blood: pkg/bless/src/lib/node_duplex.blood.
import { type Readable, type ReadableOptions } from "node:internal/stream_readable";
import { type Done, nativeStreams, type ReadableState, type WritableState } from "node:internal/stream_state";
import { type Writable, type WritableOptions } from "node:internal/stream_writable";

export interface DuplexOptions extends ReadableOptions, WritableOptions {
  allowHalfOpen?: boolean;
  readable?: boolean;
  writable?: boolean;
}
export interface Duplex extends Readable, Writable {
  _readableState: ReadableState;
  _writableState: WritableState;
  allowHalfOpen: boolean;
}
export interface DuplexConstructor {
  new (options?: DuplexOptions): Duplex;
  (options?: DuplexOptions): Duplex;
  prototype: Duplex;
}
export interface TransformOptions extends DuplexOptions {
  transform?: unknown;
  flush?: unknown;
}
export interface Transform extends Duplex {
  _transform(chunk: unknown, encoding: string, callback: Done): void;
  _flush?(callback: Done): void;
}
export interface TransformConstructor {
  new (options?: TransformOptions): Transform;
  (options?: TransformOptions): Transform;
  prototype: Transform;
}

export const Duplex = nativeStreams.Duplex as DuplexConstructor;
export const Transform = nativeStreams.Transform as TransformConstructor;
export const PassThrough = nativeStreams.PassThrough as TransformConstructor;
export const duplexPair = nativeStreams.duplexPair as (options?: DuplexOptions) => [Duplex, Duplex];
export const duplexFrom = nativeStreams.duplexFrom as (body: unknown, name?: string) => Duplex;
