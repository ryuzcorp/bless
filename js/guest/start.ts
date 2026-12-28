// What js/guest/bless.mjs calls through pkg/guest: runs modules that it was given, and their timers.

interface Program { id: number; code: string; url: string; modules: Record<string, string> }

const _program = async ({ id, code, url, modules }: Program): Promise<void> => {
  const records = new Map<string, ModuleRecord>();
  const load = (from: string) => (specifier: string, isJson: boolean): ModuleRecord => {
    const name = /^\.{0,2}\//.test(specifier) ? new URL(specifier, from).href : specifier;
    const found = records.get(name);
    if (found) return found;
    if (!Object.hasOwn(modules, name)) throw Object.assign(new Error(`Cannot find module '${name}' imported from ${from}`), { code: "ERR_MODULE_NOT_FOUND" });
    if (!isJson) return make(name, modules[name]);
    const record = _madeModule(name, ["default"], (set) => { set("default", JSON.parse(modules[name])); });
    records.set(name, record);
    return record;
  };
  const make = (name: string, source: string): ModuleRecord => {
    const find = load(name);
    return _sourceModule(name, source, name, { __proto__: null, url: name }, _dynamicImport(find), find, (record) => { records.set(name, record); });
  };
  try {
    const main = make(url, code);
    _link(main);
    await _evaluate(main);
    const { default: result } = _namespaceOf(main) as { default?: unknown };
    __bless_settled(id, true, JSON.stringify(await result) ?? "null");
  } catch (e) { __bless_settled(id, false, _failure(e)); }
};
const _failure = (e: unknown): string => e instanceof Error ? `${e.stack || e}` : `${e as string}`;

const _questions = new Map<number, [resolve: (v: unknown) => void, reject: (e: Error) => void]>();
let _lastQuestion = 0;
const _ask = (name: string) => (...args: unknown[]): Promise<unknown> => new Promise((resolve, reject) => {
  _questions.set(++_lastQuestion, [resolve, reject]);
  __bless_ask(_lastQuestion, name, args);
});
const _answered = (question: number, isOk: boolean, value: unknown): void => {
  const [resolve, reject] = _questions.get(question)!;
  _questions.delete(question);
  if (isOk) resolve(value); else reject(new Error(value as string));
};

_defineGlobals({ console, navigator: _navigator });
/// Each answers with a promise, because everything that waits for one then runs before the host goes on.
const _entry = {
  define: async (names: string[]) => { _defineGlobals(Object.fromEntries(names.map((name) => [name, _ask(name)]))); },
  run: async (program: Program) => { void _program(program); },
  timer: async (id: number) => { try { _fireTimer({ id }); } catch (e) { reportError(e); } },
  answer: async (question: number, isOk: boolean, value: unknown) => { _answered(question, isOk, value); },
  settle: async () => { for (const [, reason] of __ps_rejections()) console.error(`Unhandled rejection: ${_failure(reason)}`); },
};
