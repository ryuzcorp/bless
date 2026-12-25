// What the system calls its signals and errors, in Blood: pkg/bless/src/lib/system.blood.
type Errors = Record<string, [errno: number, text: string]>;
const native = __ps_lib("system") as { signals: () => Record<string, number>; errorsByName: () => Errors; errorsByNumber: () => Map<number, [code: string, text: string]> };

// Most programs never ask, so these are made when one does.
let _byName: Errors | undefined;
let _byNumber: Map<number, [code: string, text: string]> | undefined;
export const signals = native.signals();
export const errorsByName = (): Errors => _byName ??= native.errorsByName();
export const errorsByNumber = (): Map<number, [code: string, text: string]> => _byNumber ??= native.errorsByNumber();
