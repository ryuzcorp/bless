// `node:assert`: Node's assertions. What they do is in Blood: pkg/bless/src/lib/assert.blood.
import { isLikeWorkerd, sourceExpression } from "node:internal/host";

interface AssertModule {
  (...args: unknown[]): void;
  AssertionError: ErrorConstructor;
  Assert: new (options?: { diff?: "simple" | "full"; strict?: boolean }) => Record<string, unknown>;
  ok: (...args: unknown[]) => void;
  fail: (...args: unknown[]) => never;
  equal: (actual: unknown, expected: unknown, message?: string | Error) => void;
  notEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  deepEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  notDeepEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  deepStrictEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  notDeepStrictEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  strictEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  notStrictEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  partialDeepStrictEqual: (actual: unknown, expected: unknown, message?: string | Error) => void;
  match: (value: string, regexp: RegExp, message?: string | Error) => void;
  doesNotMatch: (value: string, regexp: RegExp, message?: string | Error) => void;
  throws: (fn: () => unknown, error?: unknown, message?: string | Error) => void;
  rejects: (fn: unknown, error?: unknown, message?: string | Error) => Promise<void>;
  doesNotThrow: (fn: () => unknown, error?: unknown, message?: string | Error) => void;
  doesNotReject: (fn: unknown, error?: unknown, message?: string | Error) => Promise<void>;
  ifError: (value: unknown) => void;
  strict: AssertModule;
}

const assert = __ps_lib("assert", undefined, { sourceExpression, isLikeWorkerd }) as AssertModule;

export const {
  AssertionError, Assert, deepEqual, deepStrictEqual, doesNotMatch, doesNotReject, doesNotThrow,
  equal, fail, ifError, match, notDeepEqual, notDeepStrictEqual, notEqual, notStrictEqual, ok,
  partialDeepStrictEqual, rejects, strict, strictEqual, throws,
} = assert;
export default assert;
