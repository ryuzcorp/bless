// The native half of Node's buffers is in Blood: pkg/bless/src/lib/buffer.blood.
import { fail } from "node:internal/codes";

export class FastBuffer extends Uint8Array {}

type Bytes = Uint8Array | ArrayBufferView | ArrayBuffer;
interface Native {
  encode: (text: string, encoding: string) => Uint8Array;
  byteLengthUtf8: (text: string) => number;
  compare: (a: Bytes, b: Bytes) => number;
  compareOffset: (source: Bytes, target: Bytes, targetStart: number, sourceStart: number, targetEnd: number, sourceEnd: number) => number;
  copy: (source: Bytes, target: Bytes, targetStart: number, sourceStart: number, count: number) => void;
  indexOfBuffer: (buffer: Bytes, value: Bytes, offset: number, encoding: number, isForward: boolean) => number;
  indexOfString: (buffer: Bytes, text: string, offset: number, encoding: number, isForward: boolean) => number;
  indexOfNumber: (buffer: Bytes, byte: number, offset: number, isForward: boolean) => number;
  /// -1 when there is nothing to fill with, and -2 when it is outside of the buffer.
  fill: (buffer: Bytes, value: unknown, start: number, end: number, encoding?: string) => number;
  isAscii: (value: Bytes) => boolean;
  isUtf8: (value: Bytes) => boolean;
  /// ICU's name for what is wrong, if it cannot be done.
  transcode: (source: Bytes, from?: string, to?: string) => Uint8Array | string;
}
/// The numbers that Node has for the encodings.
export const encodingsMap = { ascii: 0, utf8: 1, base64: 2, utf16le: 3, latin1: 4, hex: 5, buffer: 6, base64url: 7 };
export const native = __ps_lib("buffer", fail, FastBuffer.prototype) as Native;
