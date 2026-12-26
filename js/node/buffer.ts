// `node:buffer`: Node's Buffer over FastBuffer, in Blood: pkg/bless/src/lib/buffer.blood and buffer_node.blood.
import { FastBuffer } from "node:internal/buffer";
import { inspect, ownNamedProperties } from "node:internal/inspect";
import { isInsidePackage, isLikeWorkerd } from "node:internal/host";

export interface Buffer extends Uint8Array<ArrayBuffer> {
  toString(encoding?: string, start?: number, end?: number): string;
  copy(target: Uint8Array, targetStart?: number, sourceStart?: number, sourceEnd?: number): number;
  write(text: string, offset?: number | string, length?: number | string, encoding?: string): number;
  equals(other: Uint8Array): boolean;
  compare(other: Uint8Array): number;
  subarray(start?: number, end?: number): Buffer;
  slice(start?: number, end?: number): Buffer;
  fill(value: string | number | Uint8Array, offset?: number | string, end?: number, encoding?: string): this;
  toJSON(): { type: "Buffer"; data: number[] };
  swap16(): this; swap32(): this; swap64(): this;
  utf8Write(text: string, offset?: number, length?: number): number;
}
interface _BufferConstructor {
  new (value?: unknown, encodingOrOffset?: unknown, length?: number): Buffer;
  (value?: unknown, encodingOrOffset?: unknown, length?: number): Buffer;
  readonly prototype: Buffer;
  poolSize: number;
  from(value: unknown, encodingOrOffset?: unknown, length?: number): Buffer;
  alloc(size: number, fill?: string | number | Uint8Array, encoding?: string): Buffer;
  allocUnsafe(size: number): Buffer;
  allocUnsafeSlow(size: number): Buffer;
  byteLength(value: unknown, encoding?: string): number;
  isBuffer(value: unknown): value is Buffer;
  isEncoding(encoding: unknown): boolean;
  compare(a: Uint8Array, b: Uint8Array): number;
  concat(list: readonly Uint8Array[], length?: number): Buffer;
  copyBytesFrom(view: ArrayBufferView, offset?: number, length?: number): Buffer;
  of(...items: number[]): Buffer;
}
interface Native {
  Buffer: _BufferConstructor;
  SlowBuffer: (size: number) => Buffer;
  transcode: (source: Uint8Array, fromEncoding: string, toEncoding: string) => Buffer;
  isUtf8: (input: ArrayBufferView | ArrayBuffer) => boolean;
  isAscii: (input: ArrayBufferView | ArrayBuffer) => boolean;
  kMaxLength: number;
  kStringMaxLength: number;
  constants: { readonly MAX_LENGTH: number; readonly MAX_STRING_LENGTH: number };
  INSPECT_MAX_BYTES: number;
  resolveObjectURL: (id: string) => never;
}

const native = __ps_lib("buffer/node", undefined, { FastBuffer, Uint8Array, inspect, ownNamedProperties, isInsidePackage, isLikeWorkerd }) as Native;
const _btoa = btoa, _atob = atob, _Blob = Blob, _File = File;

export const Buffer: _BufferConstructor = native.Buffer;
export const {
  SlowBuffer, transcode, isUtf8, isAscii, kMaxLength, kStringMaxLength, constants, INSPECT_MAX_BYTES, resolveObjectURL,
} = native;
export { _btoa as btoa, _atob as atob, _Blob as Blob, _File as File };
export default Object.assign(native, { btoa: _btoa, atob: _atob, Blob: _Blob, File: _File });
