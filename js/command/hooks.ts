// `module.registerHooks`: functions of a program that take part in finding modules and in reading them. What this does
// follows Node's lib/internal/modules/customization_hooks.js.

interface ResolveContext { parentURL: string | undefined; importAttributes: Record<string, string>; conditions: string[] }
interface LoadContext { format: string | undefined; importAttributes: Record<string, string>; conditions: string[] }
interface Resolved { url: string; format?: string | null; importAttributes?: Record<string, string>; shortCircuit?: boolean }
interface Loaded { format?: string | null; source?: string | ArrayBuffer | ArrayBufferView | null; shortCircuit?: boolean }
type Hook<C, R> = (of: string, context: C, next: (of: string, context?: Partial<C>) => R) => R;
interface Hooks { resolve?: Hook<ResolveContext, Resolved>; load?: Hook<LoadContext, Loaded> }

const _resolveHooks: Hook<ResolveContext, Resolved>[] = [], _loadHooks: Hook<LoadContext, Loaded>[] = [];

const _registerHooks = ({ resolve, load }: Hooks): object => {
  const { validateFunction } = _builtinExports("internal/codes") as { validateFunction: (value: unknown, name: string) => void };
  if (resolve) validateFunction(resolve, "hooks.resolve");
  if (load) validateFunction(load, "hooks.load");
  // One function may be there more than once.
  const own = { resolve: resolve && ((...args: Parameters<typeof resolve>) => resolve(...args)), load: load && ((...args: Parameters<typeof load>) => load(...args)) };
  if (own.resolve) _resolveHooks.push(own.resolve);
  if (own.load) _loadHooks.push(own.load);
  const remove = (from: unknown[], one: unknown): void => { const at = from.indexOf(one); if (at >= 0) from.splice(at, 1); };
  return Object.freeze({ resolve, load, deregister: () => { remove(_resolveHooks, own.resolve); remove(_loadHooks, own.load); } });
};

const _badAnswer = (expected: string, hook: string, property: string, value: unknown): Error => {
  const { codes } = _builtinExports("internal/codes") as { codes: Record<string, new (...args: unknown[]) => Error> };
  return new codes.ERR_INVALID_RETURN_PROPERTY_VALUE(expected, hook, property, value);
};
/// Asks the hooks, the last one first. Each gets the one before it as `next`, and the first gets `last`, which is what
/// happens without any. One that does not call `next` has to say that this is no mistake.
const _askHooks = <C extends object, R extends { shortCircuit?: boolean }>(hooks: Hook<C, R>[], name: string, of: string, context: C, last: (of: string, context: C) => R, check: (of: string, answer: R) => void): R => {
  let reached = hooks.length;
  const step = (index: number) => (of: string, given?: Partial<C>): R => {
    reached = index;
    if (given && given !== context) Object.assign(context, given);
    const answer = index === 0 ? last(of, context) : hooks[index - 1](of, context, step(index - 1));
    if (index > 0 && reached === index && !answer.shortCircuit) throw _badAnswer("true", name, "shortCircuit", answer.shortCircuit);
    check(of, answer);
    return answer;
  };
  return step(hooks.length)(of, context);
};

const _checkResolved = (_specifier: string, { url, format, importAttributes }: Resolved): void => {
  if (typeof url !== "string") throw _badAnswer("a URL string", "resolve", "url", url);
  if (format && typeof format !== "string") throw _badAnswer("a string", "resolve", "format", format);
  if (importAttributes && typeof importAttributes !== "object") throw _badAnswer("an object", "resolve", "importAttributes", importAttributes);
};
const _checkLoaded = (url: string, { format, source }: Loaded): void => {
  const isMissing = typeof source !== "string" && !(source instanceof ArrayBuffer) && !ArrayBuffer.isView(source);
  if (isMissing && !url.startsWith("node:") && format !== "addon" && !(format === "commonjs" && (source === null || source === undefined))) {
    throw _badAnswer("a string, an ArrayBuffer, or a TypedArray", "load", "source", source);
  }
  if (typeof format !== "string" && format !== undefined && format !== null) throw _badAnswer("a string", "load", "format", format);
};
const _resolveWithHooks = (specifier: string, context: ResolveContext, last: (specifier: string, context: ResolveContext) => Resolved): Resolved =>
  _askHooks(_resolveHooks, "resolve", specifier, context, last, _checkResolved);
const _loadWithHooks = (url: string, context: LoadContext, last: (url: string, context: LoadContext) => Loaded): Loaded =>
  _askHooks(_loadHooks, "load", url, context, last, _checkLoaded);
