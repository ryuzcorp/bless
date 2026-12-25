// Shared error helpers for the `node:` modules. Every error carries the code that Node and
// workerd report for it, so packages can branch on it; messages match where they are stable.
import { AbortError, codes, coded, determineSpecificType, validateObject as _validateObject } from "node:internal/codes";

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

export { coded, validateString, validateNumber, validateInteger, validateBoolean, validateAbortSignal, validateFunction, validateOneOf } from "node:internal/codes";

export const notImplemented = (name: string): CodedError => new codes.ERR_METHOD_NOT_IMPLEMENTED(name);

/// What an aborted wait rejects with. The reason of the signal is its cause.
export const abortError = (reason: unknown): Error => new AbortError(undefined, reason === undefined ? undefined : { cause: reason });

/// `expected` in whole words, as "of type string".
export const invalidArgType = (name: string, expected: string, actual: unknown): CodedError =>
  coded("ERR_INVALID_ARG_TYPE", `The "${name}" argument must be ${expected}. Received ${determineSpecificType(actual)}`, TypeError);

export const missingArgs = (...names: string[]): CodedError => new codes.ERR_MISSING_ARGS(...names);

export const invalidArgValue = (name: string, value: unknown, reason?: string): CodedError => new codes.ERR_INVALID_ARG_VALUE(name, value, reason);

export const outOfRange = (name: string, range: string, value: unknown): CodedError => new codes.ERR_OUT_OF_RANGE(name, range, value);

export const unknownEncoding = (encoding: unknown): CodedError => new codes.ERR_UNKNOWN_ENCODING(encoding);

/// Anything that has properties, functions and arrays too.
export const validateObject = (value: unknown, name: string): void => _validateObject(value, name, 6);
