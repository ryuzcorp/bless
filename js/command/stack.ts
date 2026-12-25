// ---------------------------------------------------------------------------
// `Error.prepareStackTrace`
//
// A program that sets it is asked for `stack`, with one object for each function that was running.
// ---------------------------------------------------------------------------

interface Site { name: string; file: string; line: number; column: number }

const _siteOf = (text: string): Site | null => {
  const [, name = "", file, line, column] = /^\s+at (?:(.*) \()?(.*?):(\d+):(\d+)\)?$/.exec(text) ?? [];
  return file === undefined ? null : { name, file, line: Number(line), column: Number(column) };
};
/// What V8 calls a CallSite, as far as the text of a stack tells.
const _callSite = ({ name, file, line, column }: Site): Record<string, () => unknown> => {
  const isTop = name === "" || name === "<anonymous>";
  return Object.create({
    getThis: () => undefined, getTypeName: () => isTop ? "Object" : null, getFunction: () => undefined, getFunctionName: () => isTop ? null : name,
    getMethodName: () => null, getFileName: () => file, getLineNumber: () => line, getColumnNumber: () => column, getEvalOrigin: () => undefined,
    isToplevel: () => isTop, isEval: () => false, isNative: () => false, isConstructor: () => name.startsWith("new "), isAsync: () => false,
    isPromiseAll: () => false, getPromiseIndex: () => null, getScriptNameOrSourceURL: () => file, getScriptHash: () => "",
    getEnclosingLineNumber: () => line, getEnclosingColumnNumber: () => column, getPosition: () => 0,
    toString: () => `${isTop ? "" : `${name} (`}${file}:${line}:${column}${isTop ? "" : ")"}`,
  }) as Record<string, () => unknown>;
};
type Prepare = (error: unknown, sites: unknown[]) => unknown;
__ps_stack_hook((error: unknown, text: unknown): unknown => {
  const prepare = (Error as unknown as { prepareStackTrace?: Prepare }).prepareStackTrace;
  if (typeof prepare !== "function") return text;
  return prepare(error, String(text).split("\n").map(_siteOf).filter((site) => site !== null).map(_callSite));
});
(Error as unknown as { stackTraceLimit: number }).stackTraceLimit = 10;
