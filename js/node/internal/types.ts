// What a value is, whatever its prototype and its properties say: `util.types`, which `inspect` goes by too.
import { Buffer } from "node:buffer";

type Look = (value: unknown) => [string, ...unknown[]] | undefined;
/// See the native function of the same name. Not every host has it, and then the prototype has to do.
export const look: Look = (globalThis as { __ps_look?: Look }).__ps_look ?? ((value) => {
  for (const [name, Class] of _classes) if (value instanceof Class) return name === "promise" ? [name, 0, undefined] : [name, []];
  const tag = Object.prototype.toString.call(value).slice(8, -1);
  return ["Map Iterator", "Set Iterator", "Arguments", "Generator"].includes(tag) ? [tag.toLowerCase(), [], false] : undefined;
});
const _classes: Array<[string, new (...args: never[]) => unknown]> = [
  ["map", Map], ["set", Set], ["weakmap", WeakMap], ["weakset", WeakSet], ["weakref", WeakRef], ["promise", Promise], ["date", Date],
  ["regexp", RegExp], ["error", Error], ["boxed", Number], ["boxed", String], ["boxed", Boolean],
  ["boxed", Symbol as unknown as new () => unknown], ["boxed", BigInt as unknown as new () => unknown],
];
const _is = (kind: string) => (value: unknown): boolean => look(value)?.[0] === kind;

const _tagOf = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag)!.get!;
const _isTyped = (name: string) => (value: unknown): boolean => _tagOf.call(value) === name;
const _bytesOf = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
const _isBuffer = (value: unknown): boolean => {
  if (value === null || typeof value !== "object") return false;
  try { _bytesOf.call(value); return true; } catch { return false; }
};
const _isBoxed = (type: string) => (value: unknown): boolean => {
  if (!_is("boxed")(value)) return false;
  try { return typeof (_valueOf[type] as () => unknown).call(value) === type; } catch { return false; }
};
const _valueOf: Record<string, unknown> = {
  number: Number.prototype.valueOf, string: String.prototype.valueOf, boolean: Boolean.prototype.valueOf, bigint: BigInt.prototype.valueOf,
  symbol: Symbol.prototype.valueOf,
};
const _textOf = (value: unknown): string => typeof value === "function" ? Function.prototype.toString.call(value) : "";
const _hasPrototype = (value: unknown, of: () => unknown): boolean => {
  let at: unknown = value;
  while (at) { if (at === Object.getPrototypeOf(of)) return true; at = Object.getPrototypeOf(at); }
  return false;
};
const _isShared = (value: unknown): boolean => typeof SharedArrayBuffer !== "undefined" && value instanceof SharedArrayBuffer;

export const types = {
  isExternal: (_value: unknown): boolean => false,
  isDate: _is("date"), isArgumentsObject: _is("arguments"),
  isBigIntObject: _isBoxed("bigint"), isBooleanObject: _isBoxed("boolean"), isNumberObject: _isBoxed("number"),
  isStringObject: _isBoxed("string"), isSymbolObject: _isBoxed("symbol"), isBoxedPrimitive: _is("boxed"),
  isNativeError: _is("error"), isRegExp: _is("regexp"),
  isAsyncFunction: (value: unknown): boolean => typeof value === "function"
    && (_hasPrototype(value, async () => {}) || _hasPrototype(value, async function* () {})) && /^(async\b|\*|\[)/.test(_textOf(value)) || /^async\b/.test(_textOf(value)),
  isGeneratorFunction: (value: unknown): boolean => /^(static\s+)?(async\s+)?(function\s*)?\*/.test(_textOf(value)),
  isGeneratorObject: _is("generator"), isPromise: _is("promise"), isMap: _is("map"), isSet: _is("set"),
  isMapIterator: _is("map iterator"), isSetIterator: _is("set iterator"), isWeakMap: _is("weakmap"), isWeakSet: _is("weakset"),
  isArrayBuffer: _isBuffer, isSharedArrayBuffer: _isShared,
  isDataView: (value: unknown): boolean => ArrayBuffer.isView(value) && _tagOf.call(value) === undefined,
  isAnyArrayBuffer: (value: unknown): boolean => _isBuffer(value) || _isShared(value),
  isProxy: _is("proxy"),
  isModuleNamespaceObject: (value: unknown): boolean => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === null
    && Object.getOwnPropertyDescriptor(value, Symbol.toStringTag)?.value === "Module" && !Object.isExtensible(value),
  isArrayBufferView: (value: unknown): boolean => ArrayBuffer.isView(value),
  isTypedArray: (value: unknown): boolean => _tagOf.call(value) !== undefined,
  isUint8Array: _isTyped("Uint8Array"), isUint8ClampedArray: _isTyped("Uint8ClampedArray"), isUint16Array: _isTyped("Uint16Array"),
  isUint32Array: _isTyped("Uint32Array"), isInt8Array: _isTyped("Int8Array"), isInt16Array: _isTyped("Int16Array"),
  isInt32Array: _isTyped("Int32Array"), isFloat16Array: _isTyped("Float16Array"), isFloat32Array: _isTyped("Float32Array"),
  isFloat64Array: _isTyped("Float64Array"), isBigInt64Array: _isTyped("BigInt64Array"), isBigUint64Array: _isTyped("BigUint64Array"),
  isKeyObject: (_value: unknown): boolean => false,
  isCryptoKey: (value: unknown): boolean => value instanceof CryptoKey,
  isBuffer: (value: unknown): boolean => value instanceof Buffer,
};
