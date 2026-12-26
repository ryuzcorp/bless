// `Writable`, implemented in Blood: pkg/bless/src/lib/node_writable.blood.
import { nativeStreams, type Buffered, type Done, type NodeStream, type StreamOptions, type WritableState } from "node:internal/stream_state";

export interface WritableOptions extends StreamOptions {
  writableHighWaterMark?: number;
  writableObjectMode?: boolean;
  decodeStrings?: boolean;
  write?: unknown;
  writev?: unknown;
  final?: unknown;
}
interface WriteMany {
  (chunks: Buffered[], callback: Done): void;
}
export interface Writable extends NodeStream {
  _writableState: WritableState;
  _write(chunk: unknown, encoding: string, callback: Done): void;
  _writev?: WriteMany | null;
  _final?(callback: Done): void;
}
export interface WritableConstructor {
  new (options?: WritableOptions): Writable;
  (options?: WritableOptions): Writable;
  prototype: Writable;
}

export const Writable = nativeStreams.Writable as WritableConstructor;
export const makeWritableState = nativeStreams.makeWritableState as (stream: NodeStream, options: WritableOptions | undefined, isDuplex: boolean) => WritableState;
export const writableConstructed = nativeStreams.writableConstructed as (stream: Writable) => void;
