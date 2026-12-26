// Node's errors and the checks that throw them, in Blood: pkg/bless/src/lib/errors.blood.

interface NodeError extends Error { code: string }
type ErrorClass = new (...args: unknown[]) => NodeError;
type Check = (value: unknown, name?: string, ...limits: unknown[]) => void;
interface Native {
  errorClass: (code: string) => ErrorClass;
  /// Throws the error that has this code, made from `args`.
  fail: (code: string, ...args: unknown[]) => never;
  coded: (code: string | null, message: string, Base?: new (message?: string) => Error) => Error & { code?: string };
  determineSpecificType: (value: unknown) => string;
  AbortError: new (message?: string, options?: { cause?: unknown }) => NodeError;
  ErrnoException: new (errno: number, syscall: string, original?: string) => NodeError & { errno: number; syscall: string };
  convertToValidSignal: (signal: unknown) => number;
  isInt32: (value: unknown) => boolean;
  isUint32: (value: unknown) => boolean;
  normalizeEncoding: (name: unknown) => string | undefined;
  validateString: Check; validateNumber: Check; validateInteger: Check; validateInt32: Check; validateUint32: Check; validateBoolean: Check; validateFunction: Check;
  validateObject: Check; validateArray: Check; validateOneOf: Check; validateBuffer: Check; validateAbortSignal: Check;
  notImplemented: (name: string) => NodeError;
  abortError: (reason: unknown) => Error;
  invalidArgType: (name: string, expected: string, actual: unknown) => NodeError;
  missingArgs: (...names: string[]) => NodeError;
  invalidArgValue: (name: string, value: unknown, reason?: string) => NodeError;
  outOfRange: (name: string, range: string, value: unknown) => NodeError;
  unknownEncoding: (encoding: unknown) => NodeError;
  validateObjectAny: (value: unknown, name: string) => void;
}
export const {
  errorClass, fail, coded, determineSpecificType, AbortError, ErrnoException, convertToValidSignal, isInt32, isUint32, normalizeEncoding, validateString, validateNumber,
  validateInteger, validateInt32, validateUint32, validateBoolean, validateFunction, validateObject, validateArray, validateOneOf, validateBuffer, validateAbortSignal,
  notImplemented, abortError, invalidArgType, missingArgs, invalidArgValue, outOfRange, unknownEncoding, validateObjectAny,
}: Native = __ps_lib("errors") as Native;

/// Every error that something here throws, by its code: a function that makes one, of the class that the code has.
export const codes = new Proxy({} as Record<string, ErrorClass>, { get: (made, code: string) => made[code] ??= errorClass(code) });
/// What `validateObject` lets through besides plain objects: arrays and functions.
export const kValidateObjectAllowObjects = 6;
