// `node:util`, after Node's own: formatting, inspection, callbacks and parsing. What workerd
// has but needs the platform for stays a named error; everything listed here runs anywhere.
import { deepEqual as _deepEqual } from "node:internal/equal";
import { format, formatWithOptions, inspect, stripVTControlCharacters } from "node:internal/inspect";
import { nextTick } from "node:internal/next_tick";
import { types } from "node:internal/types";
import { constants as _osConstants } from "node:os";
import { Buffer as _Buffer } from "node:buffer";
import {
  coded, invalidArgType, invalidArgValue, notImplemented, outOfRange, validateFunction, validateInteger, validateString,
  type AnyFn,
} from "node:internal/errors";

// ---------------------------------------------------------------------------
// Callbacks
// ---------------------------------------------------------------------------

const promisifyCustom = Symbol.for("nodejs.util.promisify.custom");

export interface Promisified {
  (...args: never[]): Promise<unknown>;
}
export const promisify = (fn: (...args: never[]) => unknown): (...args: never[]) => Promise<unknown> => {
  validateFunction(fn, "fn");
  const custom = (fn as unknown as Record<symbol, unknown>)[promisifyCustom];
  if (typeof custom === "function") return custom as unknown as Promisified;
  return function (this: unknown, ...args: never[]): Promise<unknown> {
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    (fn as unknown as AnyFn).call(this, ...args, (error: unknown, ...values: unknown[]) => {
      if (error !== null && error !== undefined) reject(error);
      else resolve(values[0]);
    });
    return promise;
  };
};
(promisify as unknown as Record<string, unknown>).custom = promisifyCustom;

export const callbackify = (fn: (...args: never[]) => unknown): (...args: never[]) => void => {
  validateFunction(fn, "fn");
  const called = function (this: unknown, ...args: unknown[]): void {
    const callback = args.pop() as unknown as AnyFn;
    if (typeof callback !== "function") throw invalidArgType("last argument", "of type function", callback);
    // Outside of the promise, or an error of the callback would be one more rejection.
    const tell = (...news: unknown[]): void => { nextTick(() => { Reflect.apply(callback, this, news); }); };
    (Reflect.apply(fn, this, args as never[]) as Promise<unknown>).then(
      (result) => { tell(null, result); },
      (error) => { tell(error || Object.assign(coded("ERR_FALSY_VALUE_REJECTION", "Promise was rejected with falsy value"), { reason: error })); },
    );
  };
  Object.defineProperties(called, {
    ...Object.getOwnPropertyDescriptors(fn), length: { value: fn.length + 1, configurable: true }, name: { value: `${fn.name}Callbackified`, configurable: true },
  });
  return called;
};

export const inherits = (ctor: new (...args: never[]) => unknown, superCtor: new (...args: never[]) => unknown): void => {
  validateFunction(ctor, "ctor");
  validateFunction(superCtor, "superCtor");
  if (superCtor.prototype === undefined) throw invalidArgType("superCtor.prototype", "of type object", superCtor.prototype);
  Object.defineProperty(ctor, "super_", { value: superCtor, writable: true, configurable: true });
  Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
};

interface DeprecatedFn {
  (...args: never[]): unknown;
}
export const deprecate = <T extends DeprecatedFn>(fn: T, message: string, code?: string): T => {
  validateFunction(fn, "fn");
  if (code !== undefined) validateString(code, "code");
  let warned = false;
  const wrapped = function (this: unknown, ...args: never[]): unknown {
    if (!warned) {
      warned = true;
      const { process } = globalThis as { process?: { emitWarning: (text: string, name: string, code?: string) => void } };
      process?.emitWarning(message, "DeprecationWarning", code);
    }
    return (fn as unknown as AnyFn).call(this, ...args);
  };
  return wrapped as T;
};

export const debuglog = (section: string, callback?: (fn: (message: string, ...args: unknown[]) => void) => void): (message: string, ...args: unknown[]) => void => {
  validateString(section, "section");
  const enabled = (): boolean => {
    const proc = (globalThis as Record<string, unknown>).process;
    const flag = typeof proc === "object" && proc !== null && "env" in proc ? proc.env : undefined;
    const vars = typeof flag === "object" && flag !== null && "NODE_DEBUG" in flag ? flag.NODE_DEBUG : undefined;
    if (typeof vars !== "string") return false;
    const want = section.toUpperCase();
    return vars.toUpperCase().split(/[\s,]+/).some((part) => part === "*" || part === want || (part.endsWith("*") && want.startsWith(part.slice(0, -1))));
  };
  const debug = (message: string, ...args: unknown[]): void => {
    if (enabled()) console.error(section + " 1: " + format(message, ...args));
  };
  if (callback !== undefined) {
    validateFunction(callback, "callback");
    callback(debug);
  }
  return debug;
};

export const debug = debuglog;
export const log = (...args: unknown[]): void => {
  console.log(new Date().toUTCString() + " - " + format(...args));
};

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

export const isDeepStrictEqual = (a: unknown, b: unknown): boolean => _deepEqual(a, b, false);

export const isArray = Array.isArray;
export const isBoolean = (v: unknown): boolean => typeof v === "boolean";
export const isNull = (v: unknown): boolean => v === null;
export const isNullOrUndefined = (v: unknown): boolean => v === null || v === undefined;
export const isNumber = (v: unknown): boolean => typeof v === "number";
export const isObject = (v: unknown): boolean => v !== null && typeof v === "object";
export const isPrimitive = (v: unknown): boolean => v === null || (typeof v !== "object" && typeof v !== "function");
export const isString = (v: unknown): boolean => typeof v === "string";
export const isSymbol = (v: unknown): boolean => typeof v === "symbol";
export const isUndefined = (v: unknown): boolean => v === undefined;
export const isFunction = (v: unknown): boolean => typeof v === "function";
export const isDate = (v: unknown): boolean => v instanceof Date;
export const isError = (v: unknown): boolean => v instanceof Error;
export const isRegExp = (v: unknown): boolean => v instanceof RegExp;

export const isBuffer = (v: unknown): boolean => v instanceof _Buffer;

const _errorWithCode = (code: number, syscall: string, extra?: Record<string, unknown>): Error & { code?: string; errno?: number; syscall?: string } => {
  let name = "Error";
  try { name = getSystemErrorName(code); } catch { /* unknown codes stay generic */ }
  const error = new Error(name + ": " + syscall + " failed") as Error & { code?: string; errno?: number; syscall?: string };
  error.code = name === "Error" ? "UNKNOWN" : name;
  error.errno = code;
  error.syscall = syscall;
  Object.assign(error, extra);
  return error;
};

export const _errnoException = (code: number, syscall: string, path?: string): Error => {
  const extra: Record<string, unknown> = {};
  if (path !== undefined) extra.path = path;
  return _errorWithCode(code, syscall, extra);
};

export const _exceptionWithHostPort = (code: number, syscall: string, address?: string, port?: number): Error => {
  return _errorWithCode(code, syscall, { address, port });
};

export const getCallSite = (): never => {
  throw notImplemented("getCallSite");
};

const _TextEncoder = TextEncoder;
const _TextDecoder = TextDecoder;
export { format, formatWithOptions, inspect, stripVTControlCharacters, types };
export { _TextEncoder as TextEncoder, _TextDecoder as TextDecoder };
export const toUSVString = (value: unknown): string => String(value).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "�");

const _styles: Record<string, [number, number]> = {
  reset: [0, 0], bold: [1, 22], dim: [2, 22], italic: [3, 23], underline: [4, 24],
  overline: [53, 55], inverse: [7, 27], hidden: [8, 28], strikethrough: [9, 29],
  black: [30, 39], red: [31, 39], green: [32, 39], yellow: [33, 39], blue: [34, 39],
  magenta: [35, 39], cyan: [36, 39], white: [37, 39], gray: [90, 39],
  bgBlack: [40, 49], bgRed: [41, 49], bgGreen: [42, 49], bgYellow: [43, 49],
  bgBlue: [44, 49], bgMagenta: [45, 49], bgCyan: [46, 49], bgWhite: [47, 49], bgGray: [100, 49],
};

export const styleText = (format: string | string[], text: string): string => {
  const formats = Array.isArray(format) ? format : [format];
  let open = "";
  let close = "";
  for (const name of formats) {
    const codes = _styles[name];
    if (codes === undefined) throw invalidArgValue("format", name, "is not a valid style");
    open += "\u001B[" + codes[0] + "m";
    close = "\u001B[" + codes[1] + "m" + close;
  }
  return open + text + close;
};

export const aborted = (signal: unknown, resource: unknown): Promise<unknown> => {
  if (signal === null || typeof signal !== "object" || typeof (signal as AbortSignal).aborted !== "boolean") {
    throw invalidArgType("signal", "an instance of AbortSignal", signal);
  }
  if (typeof resource !== "object" || resource === null) throw invalidArgType("resource", "of type object", resource);
  const target = signal as AbortSignal;
  if (target.aborted) return Promise.resolve(undefined);
  return new Promise<unknown>((resolve) => {
    target.addEventListener("abort", () => resolve({}), { once: true });
  });
};

export const _extend = (target: Record<string, unknown>, ...sources: Array<Record<string, unknown>>): Record<string, unknown> => {
  for (const source of sources) {
    if (source === null || source === undefined) continue;
    for (const key of Object.keys(source)) target[key] = source[key];
  }
  return target;
};

export const getSystemErrorName = (code: unknown): string => {
  if (typeof code !== "number") throw invalidArgType("code", "of type number", code);
  for (const [name, value] of Object.entries(_osConstants.errno)) {
    if (value === code || value === -code) return name;
  }
  throw outOfRange("code", "a known error code", code);
};

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

export interface ParseArgsOption {
  type?: "string" | "boolean";
  short?: string;
  multiple?: boolean;
  default?: string | boolean | Array<string | boolean>;
}

export interface ParseArgsConfig {
  args?: string[];
  strict?: boolean;
  allowPositionals?: boolean;
  tokens?: boolean;
  options?: Record<string, ParseArgsOption>;
}

interface Token {
  kind: "option" | "positional" | "option-terminator";
  index: number;
  name?: string;
  rawName?: string;
  value?: string | boolean;
  inlineValue?: boolean;
}

export const parseArgs = (config?: ParseArgsConfig): { values: Record<string, string | boolean | Array<string | boolean> | undefined>; positionals: string[]; tokens?: Token[] } => {
  const args = config?.args ?? [];
  const strict = config?.strict ?? true;
  const allowPositionals = config?.allowPositionals ?? (config?.strict === false ? true : false);
  const options = config?.options ?? {};
  const values: Record<string, string | boolean | Array<string | boolean> | undefined> = {};
  const positionals: string[] = [];
  const tokens: Token[] = [];
  const shorts: Record<string, string> = {};
  for (const [name, option] of Object.entries(options)) {
    if (option.short !== undefined) {
      if (option.short.length !== 1) throw invalidArgValue("short", option.short, "must be a single character");
      shorts[option.short] = name;
    }
    if (option.default !== undefined) values[name] = option.default;
    else if (option.multiple === true) values[name] = [];
  }
  const setValue = (name: string, value: string | boolean): void => {
    const option = options[name];
    if (option?.multiple === true) {
      if (!Array.isArray(values[name])) values[name] = [];
      (values[name] as Array<string | boolean>).push(value);
    } else {
      values[name] = value;
    }
  };
  const readOption = (name: string, raw: string, index: number, inline: string | undefined, rest: string[]): number => {
    const option = options[name];
    if (option === undefined) {
      if (strict) {
        const e = new Error("Unknown option '" + raw + "'") as Error & { code?: string };
        e.code = "ERR_PARSE_ARGS_UNKNOWN_OPTION";
        throw e;
      }
      tokens.push({ kind: "option", index, name, rawName: raw, value: undefined, inlineValue: inline !== undefined });
      return 0;
    }
    if (option.type === "boolean" || option.type === undefined) {
      if (inline !== undefined && option.type === "boolean") {
        throw invalidArgValue(raw, inline, "does not take a value");
      }
      setValue(name, true);
      tokens.push({ kind: "option", index, name, rawName: raw, value: true, inlineValue: inline !== undefined });
      return 0;
    }
    if (inline !== undefined) {
      setValue(name, inline);
      tokens.push({ kind: "option", index, name, rawName: raw, value: inline, inlineValue: true });
      return 0;
    }
    const next = rest[0];
    if (next === undefined) {
      const e = new Error("Option '" + raw + "' argument missing") as Error & { code?: string };
      e.code = "ERR_PARSE_ARGS_MISSING_OPTION_VALUE";
      throw e;
    }
    setValue(name, next);
    tokens.push({ kind: "option", index, name, rawName: raw, value: next, inlineValue: false });
    return 1;
  };
  let i = 0;
  let endOfOptions = false;
  while (i < args.length) {
    const arg = args[i];
    if (!endOfOptions && arg === "--") {
      endOfOptions = true;
      tokens.push({ kind: "option-terminator", index: i });
      i++;
      continue;
    }
    if (!endOfOptions && arg.startsWith("--")) {
      const body = arg.slice(2);
      const eq = body.indexOf("=");
      if (body.startsWith("no-") && eq < 0) {
        const name = body.slice(3);
        if (options[name]?.type === "boolean" || (strict && options[name] === undefined)) {
          if (options[name] === undefined) {
            const e = new Error("Unknown option '" + arg + "'") as Error & { code?: string };
            e.code = "ERR_PARSE_ARGS_UNKNOWN_OPTION";
            throw e;
          }
          setValue(name, false);
          tokens.push({ kind: "option", index: i, name, rawName: arg, value: false, inlineValue: false });
          i++;
          continue;
        }
      }
      const name = eq < 0 ? body : body.slice(0, eq);
      i += 1 + readOption(name, arg, i, eq < 0 ? undefined : body.slice(eq + 1), args.slice(i + 1));
      continue;
    }
    if (!endOfOptions && arg.startsWith("-") && arg.length > 1) {
      const letters = arg.slice(1);
      const eq = letters.indexOf("=");
      if (eq >= 0) {
        const short = letters.slice(0, eq);
        const name = shorts[short];
        if (name === undefined) {
          if (strict) {
            const e = new Error("Unknown option '-" + short + "'") as Error & { code?: string };
            e.code = "ERR_PARSE_ARGS_UNKNOWN_OPTION";
            throw e;
          }
          tokens.push({ kind: "option", index: i });
          i++;
          continue;
        }
        i += 1 + readOption(name, arg, i, letters.slice(eq + 1), args.slice(i + 1));
        continue;
      }
      if (letters.length === 1 && shorts[letters] !== undefined) {
        const name = shorts[letters];
        if ((options[name]?.type ?? "boolean") === "string") {
          i += 1 + readOption(name, arg, i, undefined, args.slice(i + 1));
        } else {
          i += 1 + readOption(name, arg, i, undefined, []);
        }
        continue;
      }
      let consumed = 0;
      let failed = false;
      for (let j = 0; j < letters.length; j++) {
        const name = shorts[letters[j]];
        if (name === undefined || (options[name]?.type ?? "boolean") !== "boolean") { failed = true; break; }
        readOption(name, arg, i, undefined, []);
        consumed++;
      }
      if (!failed) { i++; continue; }
      const first = shorts[letters[0]];
      if (first !== undefined && (options[first]?.type ?? "boolean") === "string") {
        const inline = letters.length > 1 ? letters.slice(1) : undefined;
        i += 1 + readOption(first, arg, i, inline, args.slice(i + 1));
        continue;
      }
      if (strict) {
        const e = new Error("Unknown option '" + arg + "'") as Error & { code?: string };
        e.code = "ERR_PARSE_ARGS_UNKNOWN_OPTION";
        throw e;
      }
      tokens.push({ kind: "option", index: i });
      i++;
      continue;
    }
    if (!allowPositionals && strict) {
      const e = new Error("Unexpected argument '" + arg + "'") as Error & { code?: string };
      e.code = "ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL";
      throw e;
    }
    positionals.push(arg);
    tokens.push({ kind: "positional", index: i, value: arg });
    i++;
  }
  const out: { values: Record<string, string | boolean | Array<string | boolean> | undefined>; positionals: string[]; tokens?: Token[] } = { values, positionals };
  if (config?.tokens === true) out.tokens = tokens;
  return out;
};

// ---------------------------------------------------------------------------
// What the platform would do
// ---------------------------------------------------------------------------

interface Site { functionName: string; scriptId: string; scriptName: string; lineNumber: number; columnNumber: number; column: number }
/// The functions that are running, without this one.
export const getCallSites = (count: unknown = 8, _options?: unknown): Site[] => {
  if (typeof count === "object") count = 8;
  validateInteger(count, "frameCount", 1, 200);
  const held: { stack?: string } = {}, before = (Error as { prepareStackTrace?: unknown }).prepareStackTrace;
  (Error as { prepareStackTrace?: unknown }).prepareStackTrace = undefined;
  try { (Error as unknown as { captureStackTrace: (on: object, from: unknown) => void }).captureStackTrace(held, getCallSites); } finally { (Error as { prepareStackTrace?: unknown }).prepareStackTrace = before; }
  return (held.stack ?? "").split("\n").slice(1, 1 + (count as number)).map((line) => {
    const [, name = "", scriptName = "", lineNumber, column] = /^\s+at (?:(.*) \()?(.*?):(\d+):(\d+)\)?$/.exec(line) ?? [];
    return { functionName: name === "<anonymous>" ? "" : name, scriptId: "0", scriptName, lineNumber: Number(lineNumber), columnNumber: Number(column), column: Number(column) };
  });
};
export const getSystemErrorMap = (): never => {
  throw notImplemented("getSystemErrorMap");
};
export const getSystemErrorMessage = (): never => {
  throw notImplemented("getSystemErrorMessage");
};
export const transferableAbortSignal = (): never => {
  throw notImplemented("transferableAbortSignal");
};
export const transferableAbortController = (): never => {
  throw notImplemented("transferableAbortController");
};
export const setTraceSigInt = (): never => {
  throw notImplemented("setTraceSigInt");
};
export const diff = (): never => {
  throw notImplemented("diff");
};
export class MIMEType {
  constructor() {
    throw notImplemented("MIMEType");
  }
}
export class MIMEParams {
  constructor() {
    throw notImplemented("MIMEParams");
  }
}
export const parseEnv = (): never => {
  throw notImplemented("parseEnv");
};
export const convertProcessSignalToExitCode = (): never => {
  throw notImplemented("convertProcessSignalToExitCode");
};

const _namespace = {
  format, formatWithOptions, inspect, deprecate, debuglog, debug, log, promisify, callbackify, inherits,
  isDeepStrictEqual, isBuffer, types, TextEncoder, TextDecoder, parseArgs, toUSVString,
  stripVTControlCharacters, styleText, aborted, _extend, _errnoException, _exceptionWithHostPort,
  getSystemErrorName, getCallSite, parseEnv,
  getCallSites, getSystemErrorMap, getSystemErrorMessage, transferableAbortSignal, transferableAbortController,
  setTraceSigInt, diff, MIMEType, MIMEParams, convertProcessSignalToExitCode,
  isArray, isBoolean, isNull, isNullOrUndefined, isNumber, isObject, isPrimitive,
  isString, isSymbol, isUndefined, isFunction, isDate, isError, isRegExp,
};

export default _namespace;
