// What Node's buffers ask of its native half: text into bytes and back, comparing, searching and filling.
import { codes } from "node:internal/codes";

type Bytes = Uint8Array<ArrayBuffer>;
type Encoder = (text: string) => Bytes;
const { ERR_BUFFER_OUT_OF_BOUNDS, ERR_INVALID_ARG_TYPE, ERR_INVALID_STATE, ERR_OUT_OF_RANGE } = codes as unknown as Record<string, new (...args: unknown[]) => Error>;

/// The numbers that Node has for them.
export const encodingsMap = { ascii: 0, utf8: 1, base64: 2, utf16le: 3, latin1: 4, hex: 5, buffer: 6, base64url: 7 };

const _encoder = new TextEncoder(), _decoder = new TextDecoder("utf-8", { ignoreBOM: true });
const _view = (value: ArrayBufferView | ArrayBuffer): Bytes => {
  if ((ArrayBuffer.isView(value) ? value.buffer as ArrayBuffer : value).detached) throw new ERR_INVALID_STATE("Cannot validate on a detached buffer");
  return ArrayBuffer.isView(value) ? new Uint8Array(value.buffer as ArrayBuffer, value.byteOffset, value.byteLength) : new Uint8Array(value);
};

// Text into bytes.
export const utf8Encode: Encoder = (text) => _encoder.encode(text) as Bytes;
export const latin1Encode: Encoder = (text) => {
  // As many bytes as characters: all of them are ASCII, and the VM has done it in one go.
  const utf8 = utf8Encode(text);
  if (utf8.length === text.length) return utf8;
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
};
export const asciiEncode = latin1Encode;
export const utf16leEncode: Encoder = (text) => {
  const out = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    out[i * 2] = code;
    out[i * 2 + 1] = code >> 8;
  }
  return out;
};
/// Up to the first that is not a digit.
export const hexEncode: Encoder = (text) => {
  const digits = /^(?:[0-9a-f]{2})*/i.exec(text)![0];
  return Uint8Array.fromHex(digits) as Bytes;
};
/// Of either alphabet, up to the first `=`, without what is of neither.
export const base64Encode: Encoder = (text) => {
  try { return Uint8Array.fromBase64(text) as Bytes; } catch { /* it takes more care */ }
  const known = text.replace(/=[^]*$/, "").replace(/[^\w+/-]/g, "").replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.fromBase64(known.length % 4 === 1 ? known.slice(0, -1) : known) as Bytes;
};
export const base64urlEncode = base64Encode;
export const byteLengthUtf8 = (text: string): number => _encoder.encode(text).length;

const _checkText = (text: unknown): string => {
  if (typeof text !== "string") throw new ERR_INVALID_ARG_TYPE("string", "string", text);
  return text;
};
const _put = (target: Uint8Array, bytes: Uint8Array, offset: number, length: number, unit = 1): number => {
  let count = Math.min(bytes.length, length, target.length - offset);
  count -= count % unit;
  if (count > 0) Uint8Array.prototype.set.call(target, count === bytes.length ? bytes : bytes.subarray(0, count), offset);
  return Math.max(count, 0);
};
/// Characters that do not fit in whole are left out.
export const utf8WriteStatic = (target: Uint8Array, text: string, offset: number, length: number): number =>
  _encoder.encodeInto(_checkText(text), new Uint8Array(target.buffer, target.byteOffset + offset, Math.max(Math.min(length, target.length - offset), 0))).written;
export const latin1WriteStatic = (target: Uint8Array, text: string, offset: number, length: number): number =>
  _put(target, latin1Encode(_checkText(text)), offset, length);
export const asciiWriteStatic = latin1WriteStatic;
const _writer = (encode: Encoder, unit = 1) => function (this: Uint8Array, text: string, offset = 0, length = this.length - offset): number {
  _checkText(text);
  if (offset < 0 || offset > this.length) throw new ERR_BUFFER_OUT_OF_BOUNDS("offset");
  if (length < 0) throw new ERR_BUFFER_OUT_OF_BOUNDS("length");
  return _put(this, encode(text), offset, length, unit);
};
export const base64Write = _writer(base64Encode), base64urlWrite = _writer(base64urlEncode), hexWrite = _writer(hexEncode), ucs2Write = _writer(utf16leEncode, 2);

// Bytes into text.
const _latin1 = (bytes: Bytes): string => {
  const text = _decoder.decode(bytes);
  return text.length === bytes.length && !text.includes("\ufffd") ? text : _fromCodes(bytes);
};
const _fromCodes = (bytes: Uint8Array | Uint16Array): string => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 4096) out += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return out;
};
const _slicer = (decode: (bytes: Bytes) => string) => function (this: Uint8Array, start: unknown = 0, end: unknown = this.length): string {
  const from = Math.trunc(Number(start)) || 0, to = Math.max(Math.trunc(Number(end)) || 0, from);
  if (from < 0 || to > this.length) throw Object.assign(new ERR_OUT_OF_RANGE("index", `>= 0 and <= ${this.length}`, from < 0 ? from : to), { message: "Index out of range" });
  return decode(new Uint8Array(this.buffer as ArrayBuffer, this.byteOffset + from, to - from));
};
export const utf8Slice = _slicer((bytes) => _decoder.decode(bytes));
export const latin1Slice = _slicer(_latin1);
export const asciiSlice = _slicer((bytes) => _latin1(bytes.map((byte) => byte & 127)));
/// They are copied first: units of two bytes can only be seen at even places.
export const ucs2Slice = _slicer((bytes) => _fromCodes(new Uint16Array(bytes.slice(0, bytes.length & ~1).buffer)));
export const hexSlice = _slicer((bytes) => bytes.toHex());
export const base64Slice = _slicer((bytes) => bytes.toBase64());
export const base64urlSlice = _slicer((bytes) => bytes.toBase64({ alphabet: "base64url", omitPadding: true }));

const _hexAt = (bytes: Uint8Array, from: number): string => new Uint8Array(bytes.buffer as ArrayBuffer, bytes.byteOffset + from, Math.min(bytes.length - from, 4096)).toHex();
export const compareBytes = (a: Uint8Array, b: Uint8Array): number => {
  const both = Math.min(a.length, b.length);
  let i = 0;
  // The VM compares text faster than this can bytes.
  while (both - i >= 64 && _hexAt(a, i) === _hexAt(b, i)) i += 4096;
  for (; i < both; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return Math.sign(a.length - b.length);
};
export const compareOffset = (source: Uint8Array, target: Uint8Array, targetStart: number, sourceStart: number, targetEnd: number, sourceEnd: number): number => {
  if (sourceStart > source.length) throw new ERR_OUT_OF_RANGE("sourceStart", `<= ${source.length}`, sourceStart);
  if (targetStart > target.length) throw new ERR_OUT_OF_RANGE("targetStart", `<= ${target.length}`, targetStart);
  return compareBytes(_view(source).subarray(sourceStart, sourceEnd), _view(target).subarray(targetStart, targetEnd));
};
export const copyBytes = (source: ArrayBufferView, target: ArrayBufferView, targetStart: number, sourceStart: number, count: number): void => {
  _view(target).set(_view(source).subarray(sourceStart, sourceStart + count), targetStart);
};

/// Where a search begins, or -1 for nowhere. An offset below zero counts from the end.
const _searchStart = (length: number, offset: number, sought: number, isForward: boolean): number => {
  if (offset < 0) return offset + length >= 0 ? length + offset : isForward || sought === 0 ? 0 : -1;
  if (offset + sought <= length) return offset;
  if (sought === 0) return length;
  return isForward ? -1 : length - 1;
};
const _search = (bytes: Bytes | Uint16Array<ArrayBuffer>, sought: Bytes | Uint16Array<ArrayBuffer>, from: number, isForward: boolean): number => {
  const last = bytes.length - sought.length, first = sought[0];
  for (let at = isForward ? from : Math.min(from, last); at >= 0 && at <= last; at += isForward ? 1 : -1) {
    at = (isForward ? bytes.indexOf(first, at) : bytes.lastIndexOf(first, at));
    if (at < 0 || at > last) return -1;
    let same = 1;
    while (same < sought.length && bytes[at + same] === sought[same]) same++;
    if (same === sought.length) return at;
  }
  return -1;
};
export const indexOfBuffer = (buffer: Uint8Array, value: Uint8Array, offset: number, encoding: number, isForward: boolean): number => {
  const bytes = _view(buffer), sought = _view(value);
  const from = _searchStart(bytes.length, Math.trunc(offset), sought.length, isForward);
  if (sought.length === 0) return from;
  if (from < 0 || sought.length > bytes.length || isForward && from + sought.length > bytes.length) return -1;
  if (encoding !== encodingsMap.utf16le) return _search(bytes, sought, from, isForward);
  if (bytes.length < 2 || sought.length < 2) return -1;
  const units = (of: Bytes): Uint16Array<ArrayBuffer> => new Uint16Array(of.slice(0, of.length & ~1).buffer);
  const at = _search(units(bytes), units(sought), from >> 1, isForward);
  return at < 0 ? -1 : at * 2;
};
export const indexOfString = (buffer: Uint8Array, text: string, offset: number, encoding: number, isForward: boolean): number =>
  indexOfBuffer(buffer, encoding === encodingsMap.utf16le ? utf16leEncode(text) : encoding === encodingsMap.latin1 ? latin1Encode(text) : utf8Encode(text), offset, encoding, isForward);
export const indexOfNumber = (buffer: Uint8Array, byte: number, offset: number, isForward: boolean): number => {
  const from = _searchStart(buffer.length, Math.trunc(offset), 1, isForward);
  if (from < 0 || buffer.length === 0) return -1;
  return isForward ? _view(buffer).indexOf(byte & 255, from) : _view(buffer).lastIndexOf(byte & 255, from);
};

const _encoders: Record<string, Encoder> = {
  utf8: utf8Encode, "utf-8": utf8Encode, latin1: latin1Encode, binary: latin1Encode, ascii: asciiEncode, hex: hexEncode, base64: base64Encode, base64url: base64urlEncode,
  ucs2: utf16leEncode, "ucs-2": utf16leEncode, utf16le: utf16leEncode, "utf-16le": utf16leEncode,
};
/// Again and again until the end: -1 when there is nothing to fill with, and -2 when it is outside of the buffer.
export const fillBytes = (buffer: Uint8Array, value: string | Uint8Array | number | null, start: number, end: number, encoding = "utf8"): number => {
  if (start > end || end > buffer.length) return -2;
  const bytes = _view(buffer);
  if (typeof value !== "string" && !ArrayBuffer.isView(value)) { bytes.fill(Number(value) & 255, start, end); return 0; }
  const given = typeof value === "string" ? _encoders[encoding.toLowerCase()](value) : _view(value);
  if (given.length === 0) return -1;
  let filled = Math.min(given.length, end - start);
  bytes.set(given.subarray(0, filled), start);
  for (; filled < end - start; filled *= 2) bytes.copyWithin(start + filled, start, Math.min(start + filled, end - filled));
  return 0;
};

export const isAsciiBytes = (value: ArrayBufferView | ArrayBuffer): boolean => _view(value).every((byte) => byte < 128);
export const isUtf8Bytes = (value: ArrayBufferView | ArrayBuffer): boolean => {
  const bytes = _view(value);
  try { new TextDecoder("utf-8", { fatal: true }).decode(bytes); return true; } catch { return false; }
};

/// ICU's name for what is wrong, if it cannot be done. What an encoding does not have becomes `?`.
export const transcodeBytes = (source: Uint8Array, from: string | undefined, to: string | undefined): Bytes | string => {
  const known = ["utf8", "utf16le", "latin1", "ascii"];
  if (!known.includes(from!) || !known.includes(to!)) return "U_ILLEGAL_ARGUMENT_ERROR";
  let text: string;
  if (from === "utf8") text = utf8Slice.call(source);
  else if (from === "utf16le") {
    text = ucs2Slice.call(source);
    if (source.length % 2 !== 0 || !text.isWellFormed()) return "U_INVALID_CHAR_FOUND";
  } else {
    text = latin1Slice.call(source);
    if (from === "ascii") text = text.replace(/[^\0-\x7f]/g, "\ufffd");
  }
  if (to === "utf8") return utf8Encode(text);
  if (to === "utf16le") return utf16leEncode(text);
  return latin1Encode(text.replace(to === "ascii" ? /[^\0-\x7f]/gu : /[^\0-\xff]/gu, "?"));
};
