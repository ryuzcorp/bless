// `node:util`: formatting, inspection, callbacks, parsing, MIME types and helpers.
// What it does is in Blood: pkg/bless/src/lib/util.blood and parse_args.blood.
import { deepEqual } from "node:internal/equal";
import { format, formatWithOptions, inspect, stripVTControlCharacters } from "node:internal/inspect";
import { nextTick } from "node:internal/next_tick";
import { types } from "node:internal/types";
import { Buffer } from "node:buffer";
import { fail } from "node:internal/codes";

export interface Promisified { (...args: never[]): Promise<unknown> }
export interface ParseArgsOption { type?: "string" | "boolean"; short?: string; multiple?: boolean; default?: string | boolean | Array<string | boolean> }
export interface ParseArgsConfig { args?: string[]; strict?: boolean; allowPositionals?: boolean; tokens?: boolean; options?: Record<string, ParseArgsOption> }
interface Token { kind: "option" | "positional" | "option-terminator"; index: number; name?: string; rawName?: string; value?: string | boolean; inlineValue?: boolean }
interface Site { functionName: string; scriptId: string; scriptName: string; lineNumber: number; columnNumber: number; column: number }

interface Native {
  promisify: ((fn: (...args: never[]) => unknown) => Promisified) & { custom: symbol };
  callbackify: (fn: (...args: never[]) => unknown) => (...args: never[]) => void;
  inherits: (ctor: new (...args: never[]) => unknown, superCtor: new (...args: never[]) => unknown) => void;
  deprecate: <T extends (...args: never[]) => unknown>(fn: T, message: string, code?: string) => T;
  debuglog: (section: string, callback?: (fn: (message: string, ...args: unknown[]) => void) => void) => (message: string, ...args: unknown[]) => void;
  debug: (section: string, callback?: (fn: (message: string, ...args: unknown[]) => void) => void) => (message: string, ...args: unknown[]) => void;
  log: (...args: unknown[]) => void;
  isDeepStrictEqual: (a: unknown, b: unknown) => boolean;
  isPartialDeepStrictEqual: (a: unknown, b: unknown) => boolean;
  markPromiseAsHandled: (promise: Promise<unknown>) => void;
  isBoolean: (v: unknown) => boolean; isNull: (v: unknown) => boolean; isNullOrUndefined: (v: unknown) => boolean;
  isNumber: (v: unknown) => boolean; isObject: (v: unknown) => boolean; isPrimitive: (v: unknown) => boolean;
  isString: (v: unknown) => boolean; isSymbol: (v: unknown) => boolean; isUndefined: (v: unknown) => boolean;
  isFunction: (v: unknown) => boolean; isDate: (v: unknown) => boolean; isError: (v: unknown) => boolean;
  isRegExp: (v: unknown) => boolean; isBuffer: (v: unknown) => boolean;
  _errnoException: (code: number, syscall: string, path?: string) => Error;
  _exceptionWithHostPort: (code: number, syscall: string, address?: string, port?: number) => Error;
  getCallSite: () => never;
  toUSVString: (value: unknown) => string;
  styleText: (format: string | string[], text: string) => string;
  aborted: (signal: unknown, resource: unknown) => Promise<unknown>;
  _extend: (target: Record<string, unknown>, ...sources: Array<Record<string, unknown>>) => Record<string, unknown>;
  getSystemErrorName: (code: unknown) => string;
  getSystemErrorMap: () => Map<number, [string, string]>;
  getSystemErrorMessage: () => never;
  parseArgs: (config?: ParseArgsConfig) => { values: Record<string, string | boolean | Array<string | boolean> | undefined>; positionals: string[]; tokens?: Token[] };
  parseEnv: (content: string) => Record<string, string>;
  getCallSites: (count?: unknown, options?: unknown) => Site[];
  transferableAbortSignal: () => never; transferableAbortController: () => never;
  setTraceSigInt: () => never; diff: () => never; convertProcessSignalToExitCode: () => never;
  MIMEType: new (input: string) => { type: string; subtype: string; readonly essence: string; readonly params: InstanceType<Native["MIMEParams"]>; toString(): string; toJSON(): string };
  MIMEParams: new () => { get(name: string): string | null; set(name: string, value: string): void; has(name: string): boolean; delete(name: string): void; entries(): IterableIterator<[string, string]>; keys(): IterableIterator<string>; values(): IterableIterator<string>; [Symbol.iterator](): IterableIterator<[string, string]>; toString(): string };
}

const native = __ps_lib("util", fail, { deepEqual, nextTick, Buffer, format }) as Native;

export const isArray = Array.isArray;
const _TextEncoder = TextEncoder;
const _TextDecoder = TextDecoder;
export { format, formatWithOptions, inspect, stripVTControlCharacters, types };
export { _TextEncoder as TextEncoder, _TextDecoder as TextDecoder };
export const {
  promisify, callbackify, inherits, deprecate, debuglog, debug, log, isDeepStrictEqual, isPartialDeepStrictEqual, markPromiseAsHandled,
  isBoolean, isNull, isNullOrUndefined, isNumber, isObject, isPrimitive, isString, isSymbol,
  isUndefined, isFunction, isDate, isError, isRegExp, isBuffer, _errnoException,
  _exceptionWithHostPort, getCallSite, toUSVString, styleText, aborted, _extend,
  getSystemErrorName, getSystemErrorMap, getSystemErrorMessage, parseArgs, parseEnv,
  getCallSites, transferableAbortSignal, transferableAbortController, setTraceSigInt, diff,
  convertProcessSignalToExitCode, MIMEType, MIMEParams,
} = native;

export default {
  format, formatWithOptions, inspect, stripVTControlCharacters, types, TextEncoder, TextDecoder,
  isArray, ...native,
};
