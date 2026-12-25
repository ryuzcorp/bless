// Deep equality comparisons. What they do is in Blood: pkg/bless/src/lib/equal.blood.
interface Native {
  deepEqual: (actual: unknown, expected: unknown, isLoose: boolean) => boolean;
  partialEqual: (actual: unknown, expected: unknown) => boolean;
}
export const { deepEqual, partialEqual } = __ps_lib("equal") as Native;
