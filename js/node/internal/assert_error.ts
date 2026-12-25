// `AssertionError` and its Myers diff. What they do is in Blood: pkg/bless/src/lib/diff.blood.
interface Native {
  AssertionError: ErrorConstructor;
  isError: (value: unknown) => boolean;
}
export const { AssertionError, isError } = __ps_lib("assert_error") as Native;
