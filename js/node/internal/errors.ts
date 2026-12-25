// Shared error helpers for the `node:` modules. Every error carries the code that Node and
// workerd report for it, so packages can branch on it; messages match where they are stable.
export interface CodedError extends Error {
  code?: string;
}

/// The symbol `util.inspect` looks for; a unique symbol keeps it out of numeric indexing.
export const inspectCustom: unique symbol = Symbol.for("nodejs.util.inspect.custom");

/// Callables the modules pass around, as named interfaces: inline function types do not survive
/// type stripping in `as` casts or inside parentheses.
export interface AnyFn {
  (...args: unknown[]): unknown;
}
export interface VoidFn {
  (...args: unknown[]): void;
}
export interface Thunk {
  (): unknown;
}

export const coded = (code: string | null, message: string, Base: new (message?: string) => Error = Error): CodedError => {
  const e = new Base(message) as CodedError;
  if (code !== null) e.code = code;
  return e;
};

export const notImplemented = (name: string): CodedError =>
  coded("ERR_METHOD_NOT_IMPLEMENTED", "The " + name + " method is not implemented");

/// What was given instead of the right type, in Node's words.
const _received = (value: unknown): string => {
  if (value === null || value === undefined) return String(value);
  if (typeof value === "object") {
    const name = (value as object).constructor?.name;
    return name && name !== "Object" ? "an instance of " + name : "an instance of Object";
  }
  if (typeof value === "function") return "function " + (value as Function).name;
  const text = _shown(value);
  return "type " + typeof value + " (" + (text.length > 28 ? text.slice(0, 25) + "..." : text) + ")";
};
/// A value of the right type that is not one of those allowed.
const _shown = (value: unknown): string =>
  typeof value === "string" ? "'" + value + "'" : typeof value === "bigint" ? value + "n" : value !== null && typeof value === "object" ? _received(value) : String(value);

/// What an aborted wait rejects with. The reason of the signal is its cause.
export const abortError = (reason: unknown): Error =>
  Object.assign(new Error("The operation was aborted", reason === undefined ? undefined : { cause: reason }), { code: "ABORT_ERR", name: "AbortError" });

export const invalidArgType = (name: string, expected: string, actual: unknown): TypeError =>
  coded("ERR_INVALID_ARG_TYPE", "The \"" + name + "\" argument must be " + expected + ". Received " + _received(actual), TypeError) as TypeError;

export const missingArgs = (...names: string[]): TypeError =>
  coded("ERR_MISSING_ARGS", names.map((n) => "The \"" + n + "\" argument must be specified").join(", "), TypeError) as TypeError;

export const invalidArgValue = (name: string, value: unknown, reason = "is invalid"): TypeError =>
  coded("ERR_INVALID_ARG_VALUE", "The argument '" + name + "' " + reason + ". Received " + _shown(value), TypeError) as TypeError;

export const outOfRange = (name: string, range: string, value: unknown): RangeError =>
  coded("ERR_OUT_OF_RANGE", "The value of \"" + name + "\" is out of range. It must be " + range + ". Received " + _shown(value), RangeError) as RangeError;

export const unknownEncoding = (encoding: unknown): TypeError =>
  coded("ERR_UNKNOWN_ENCODING", "Unknown encoding: " + String(encoding), TypeError) as TypeError;

export const validateString = (value: unknown, name: string): void => {
  if (typeof value !== "string") throw invalidArgType(name, "of type string", value);
};

const _checkRange = (value: number, name: string, min?: number, max?: number): void => {
  if ((min !== undefined && value < min) || (max !== undefined && value > max) || ((min !== undefined || max !== undefined) && Number.isNaN(value))) {
    throw outOfRange(name, [min !== undefined ? `>= ${min}` : "", max !== undefined ? `<= ${max}` : ""].filter(Boolean).join(" && "), value);
  }
};
export const validateNumber = (value: unknown, name: string, min?: number, max?: number): void => {
  if (typeof value !== "number") throw invalidArgType(name, "of type number", value);
  _checkRange(value, name, min, max);
};

export const validateInteger = (value: unknown, name: string, min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER): void => {
  if (typeof value !== "number") throw invalidArgType(name, "of type number", value);
  if (!Number.isInteger(value)) throw outOfRange(name, "an integer", value);
  _checkRange(value, name, min, max);
};

export const validateBoolean = (value: unknown, name: string): void => {
  if (typeof value !== "boolean") throw invalidArgType(name, "of type boolean", value);
};

export const validateAbortSignal = (value: unknown, name: string): void => {
  if (value !== undefined && (value === null || typeof value !== "object" || !("aborted" in value))) throw invalidArgType(name, "an instance of AbortSignal", value);
};

export const validateObject = (value: unknown, name: string): void => {
  if (value === null || (typeof value !== "object" && typeof value !== "function")) {
    throw invalidArgType(name, "of type object", value);
  }
};

export const validateFunction = (value: unknown, name: string): void => {
  if (typeof value !== "function") throw invalidArgType(name, "of type function", value);
};

export const validateOneOf = (value: unknown, name: string, oneOf: string[]): void => {
  if (!oneOf.includes(String(value))) throw invalidArgValue(name, value, "must be one of: " + oneOf.map((v) => "'" + v + "'").join(", "));
};

export default {
  notImplemented, invalidArgType, missingArgs, invalidArgValue, outOfRange, unknownEncoding,
  validateString, validateNumber, validateInteger, validateBoolean, validateAbortSignal, validateObject, validateFunction, validateOneOf,
  inspectCustom,
};
