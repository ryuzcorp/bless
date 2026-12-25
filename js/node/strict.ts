// `node:assert/strict`, after Node's own: the strict spelling, where even `equal` is `===`.
import { strict } from "node:assert";

export const {
  AssertionError, Assert, deepEqual, deepStrictEqual, doesNotMatch, doesNotReject, doesNotThrow, equal, fail, ifError, match, notDeepEqual,
  notDeepStrictEqual, notEqual, notStrictEqual, ok, partialDeepStrictEqual, rejects, strictEqual, throws,
} = strict as unknown as Record<string, (...args: unknown[]) => unknown>;
export { strict };
export default strict;
