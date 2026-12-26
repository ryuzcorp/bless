// Shared error helpers for `node:` modules: implemented in Blood (pkg/bless/src/lib/errors.blood).

export interface CodedError extends Error {
  code?: string;
}

export const inspectCustom: unique symbol = Symbol.for("nodejs.util.inspect.custom");

export interface AnyFn { (...args: unknown[]): unknown }
export interface VoidFn { (...args: unknown[]): void }
export interface Thunk { (): unknown }

export {
  coded, notImplemented, abortError, invalidArgType, missingArgs, invalidArgValue, outOfRange, unknownEncoding,
  validateString, validateNumber, validateInteger, validateBoolean, validateAbortSignal, validateFunction, validateOneOf,
  validateObjectAny as validateObject,
} from "node:internal/codes";
