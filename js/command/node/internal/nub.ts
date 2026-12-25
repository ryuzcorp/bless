// What stands in for the native addon of Nub (https://nubjs.com), which starts this in the place of Node. Its hooks ask
// the addon how to read TypeScript. The answers are in Blood: pkg/command/tsconfig.blood and pkg/bless/src/parser/transform.blood.
import { dirname } from "node:path";
import { loader } from "node:internal/command";

interface Refusal { code: string; message?: string }
const _ask = <T>(operation: "transform" | "tsconfig" | "find" | "json", ...args: unknown[]): T | Refusal => __bless_module(operation, ...args) as T | Refusal;
const _refusalOf = (answer: unknown): string | undefined => typeof answer === "object" && answer !== null && "code" in answer ? (answer as Refusal).message ?? (answer as Refusal).code : undefined;

export const loadTsconfig = (dir: string, explicit?: string): object => {
  const found = _ask<{ path: string; text: string; options: Record<string, unknown> }>("tsconfig", dir, explicit ?? ""), message = _refusalOf(found);
  const base = { customConditions: [] as unknown, diagnostics: [] as string[], reportedByParent: false };
  if (message !== undefined) return { ...base, path: explicit ?? null, compilerOptions: null, tsconfigHash: "", diagnostics: [message] };
  const { path, text, options } = found as { path: string; text: string; options: Record<string, unknown> };
  return { ...base, path: path || null, compilerOptions: path === "" ? null : options, tsconfigHash: text, customConditions: options.customConditions ?? [] };
};
export const resolveTs = (specifier: string, parent: string, explicit?: string): string | null => {
  if (parent.includes("/node_modules/")) return null;
  const found = _ask<string>("find", specifier, parent === "" ? loader.cwd() : dirname(parent), explicit ?? "");
  return typeof found === "string" && found !== "" ? found : null;
};

interface Options {
  lang?: string; typescript?: { onlyRemoveTypeImports?: boolean }; decorator?: { legacy?: boolean; emitDecoratorMetadata?: boolean };
  jsx?: { runtime?: string; importSource?: string; pragma?: string; pragmaFrag?: string };
}
/// The names of tsconfig.json for what Nub has read from it.
const _transform = (source: string, file: string, format: string, { lang = "ts", typescript, decorator, jsx }: Options = {}): string | Refusal =>
  _ask<string>("transform", source, file, format, {
    lang,
    verbatimModuleSyntax: typescript?.onlyRemoveTypeImports === true, experimentalDecorators: decorator?.legacy === true, emitDecoratorMetadata: decorator?.emitDecoratorMetadata === true,
    jsx: jsx?.runtime === "classic" ? "react" : "react-jsx", ...jsx?.importSource && { jsxImportSource: jsx.importSource }, ...jsx?.pragma && { jsxFactory: jsx.pragma }, ...jsx?.pragmaFrag && { jsxFragmentFactory: jsx.pragmaFrag },
  });
/// Only its own decorators, and JSX, make it change a file of JavaScript.
export const detectModuleInfo = (file: string, source: string, lang?: string): object => {
  const code = lang === undefined || !/^js$/.test(lang) ? _transform(source, file, "module", { lang, decorator: { legacy: true }, typescript: { onlyRemoveTypeImports: true } }) : source;
  const isModule = typeof code === "string" && loader.formatOf(code, file) === "module";
  return {
    hasValueEsmSyntax: isModule, hasDecorators: /^\s*@[\w$]/m.test(source), transformableSyntax: false,
    blocksCommonjs: isModule && /\bimport\.meta\b|^(?:[^\n]*[=\s(])?await\b/m.test(code),
  };
};
export const transformCached = (file: string, source: string, options: Options | undefined, _ext: string, _config: string, _type: string, format: string): object => {
  const kind = format === "c" ? "commonjs" : "module", code = _transform(source, file, kind, options), message = _refusalOf(code);
  return { format: kind, code: message === undefined ? code : "", errors: message === undefined ? [] : [{ message }] };
};

export const jsoncToJs = (source: string): string => `export default ${_ask<string>("json", source) as string};\n`;
const _absent = (what: string) => (): never => { throw new Error(`${what} is not supported by Bless`); };
export const json5ToJs = _absent("JSON5"), yamlToJs = _absent("YAML"), tomlToJs = _absent("TOML");
/// There are no threads to make ready.
export const warmThreadpool = (): boolean => false;
export const onFirstLoopTurn = (): boolean => false;
export default { loadTsconfig, resolveTs, detectModuleInfo, transformCached, jsoncToJs, json5ToJs, yamlToJs, tomlToJs, warmThreadpool, onFirstLoopTurn };
