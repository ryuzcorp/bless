// Finds and runs the modules of a program: those of Node that Bless has, ES modules, and CommonJS as Node's
// `node:module` has it, for tools reach into that.

/// By the name behind `node:`. `node:internal/...` is for each other only.
const _builtinNames = [
  "assert", "assert/strict", "async_hooks", "buffer", "child_process", "cluster", "console", "constants", "crypto", "dgram",
  "diagnostics_channel", "dns", "dns/promises", "domain", "events", "fs", "fs/promises", "http", "http2", "https", "inspector",
  "inspector/promises", "module", "net", "os", "path", "path/posix", "path/win32", "perf_hooks", "process", "punycode",
  "querystring", "readline", "readline/promises", "repl", "stream", "stream/consumers", "stream/promises", "stream/web",
  "string_decoder", "sys", "timers", "timers/promises", "tls", "tty", "url", "util", "util/types", "v8", "vm", "wasi",
  "worker_threads", "zlib",
];
const _builtinSet = new Set(_builtinNames);
/// Only with the prefix, for packages have the bare names.
const _prefixOnly = new Set(["sea", "sqlite", "test", "test/reporters"]);
const _builtinOf = (specifier: string): string | null => {
  if (!specifier.startsWith("node:")) return _builtinSet.has(specifier) ? specifier : null;
  const name = specifier.slice(5);
  if (_builtinSet.has(name)) return name;
  throw Object.assign(new Error(`No such built-in module: ${specifier}`), { code: "ERR_UNKNOWN_BUILTIN_MODULE" });
};

const _records = new Map<string, ModuleRecord>();
const _addRecord = (key: string) => (record: ModuleRecord): void => { _records.set(key, record); };

// ---------------------------------------------------------------------------
// Modules of Node
// ---------------------------------------------------------------------------

/// What takes the place of a module that Bless does not have. Packages import some for a few of their functions, so it
/// loads, and throws when it is used.
const _absent = (name: string): ModuleRecord => {
  const refuse = (what: string) => function (): never { throw Object.assign(new Error(`${what} is not supported by Bless`), { code: "ERR_NOT_SUPPORTED" }); };
  const made: Record<string, unknown> = {};
  const whole: unknown = new Proxy(refuse(`node:${name}`), {
    get(target, key, receiver) {
      if (key === "default") return whole;
      if (typeof key === "symbol" || key === "then" || key === "__esModule" || key in target) return Reflect.get(target, key, receiver);
      return made[key] ??= refuse(`node:${name}.${key}`);
    },
  });
  const record = _madeModule(`node:${name}`, ["default"], (set) => { set("default", whole); });
  record.late = (key) => {
    const cells = __ps_cells(1) as Unit;
    __ps_cell_set(cells, 0, (whole as Record<string, unknown>)[key]);
    return [cells, 0];
  };
  return record;
};
const _valuesModule = (name: string, values: Record<string, unknown>): ModuleRecord =>
  _madeModule(name, Object.keys(values), (set) => { for (const [key, value] of Object.entries(values)) set(key, value); });

/// The first of a stack that is not of a built-in module.
const _FRAME = /\n    at (?:.* \()?(?!node:)((?:file:\/)?\/[^\n]*|\[eval\]):(\d+):(\d+)\)?(?=\n|$)/;
/// The text of `-e`, which is in no file.
let _evalText = "";
/// The first line of the call that a stack begins at, outside of the built-in modules.
const _sourceExpression = (stack: string): string | undefined => {
  const at = _FRAME.exec(stack);
  if (!at) return undefined;
  let line: string | undefined;
  try { line = (at[1].endsWith("[eval]") ? _evalText : _readFile(at[1].startsWith("file:") ? _toPath(at[1]) : at[1])).split("\n")[Number(at[2]) - 1]; } catch { return undefined; }
  if (line === undefined) return undefined;
  let depth = 0;
  const token = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|[();]/g, start = token.lastIndex = Number(at[3]) - 1;
  for (let found = token.exec(line); found; found = token.exec(line)) {
    if (found[0] === "(") depth++;
    else if (found[0] === ";" && depth === 0) return line.slice(start, found.index);
    else if (found[0] === ")" && --depth === 0) return line.slice(start, found.index + 1);
  }
  return line.slice(start);
};

const _VmURL = URL;

/// The modules that are made here.
const _made: Record<string, () => Record<string, unknown>> = {
  "async_hooks": () => _ASYNC_HOOKS_MODULE as unknown as Record<string, unknown>,
  "internal/timers": () => ({ setTimeout, setInterval, clearTimeout, setRef: (id: number, on: boolean) => { __bless_system("ref", id, on); } }),
  "internal/command": () => ({ loader: { clock: performance, VmURL: _VmURL, Module: _Module, exportsOf: _builtinExports, names: _builtinNames, formatOf: _formatOfCode, registerHooks: _registerHooks, syncBuiltins: _syncBuiltins, clearUncaught: (handler: ((e: unknown) => void) | null) => { _capture = handler; }, events: _events, cwd: () => _cwd, encode: _encode, decode: _decode, ports: _ports } }),
  "internal/host": () => ({
    sourceExpression: _sourceExpression,
    isInsidePackage: (stack: string) => _FRAME.exec(stack)?.[1].includes("/node_modules/") === true,
    isLikeWorkerd: false,
  }),
  // js/node/net.ts asks for it, and says that there are no connections when one is made.
  "sockets": () => ({ connect: () => { throw new Error("Connections are not supported by Bless"); } }),
};
const _builtin = (name: string): ModuleRecord => {
  const url = `node:${name}`, known = _records.get(url);
  if (known) return known;
  let record: ModuleRecord;
  const text = name in _made ? null : __bless_module("compiled", url) as Uint8Array | null;
  if (name in _made) record = _valuesModule(url, _made[name]());
  else if (text === null) record = _absent(name);
  else {
    const find = (specifier: string): ModuleRecord => _builtin(specifier.slice(5));
    return _sourceModule(url, text, url, {}, undefined, find, _addRecord(url));
  }
  _records.set(url, record);
  return record;
};
const _ready = (url: string): ModuleRecord => {
  const record = _builtin(url.slice(5));
  _link(record);
  _evaluate(record);
  return record;
};
const _whole = new Map<string, unknown>();
/// What `require` gives for a module of Node: its default export. Where that is a function, as for `events`, it has the
/// other exports too, so that an `import` finds the same in it as in the namespace.
const _builtinExports = (name: string): unknown => {
  if (_whole.has(name)) return _whole.get(name);
  const exports = _namespaceOf(_ready(`node:${name}`)) as Record<string, unknown>;
  const main = exports.default ?? { ...exports };
  if (typeof main === "function") for (const key of Object.keys(exports)) {
    if (!Object.hasOwn(main, key)) Object.defineProperty(main, key, { value: exports[key], writable: true, configurable: true });
  }
  _whole.set(name, main);
  return main;
};

/// Gives the names of the modules of Node what their default exports have by now, for a program may change those.
const _syncBuiltins = (): void => {
  for (const [name, whole] of _whole) {
    for (const [key, cell] of _builtin(name).names) {
      if (key !== "default" && Object.hasOwn(whole as object, key)) __ps_cell_set(...cell, (whole as Record<string, unknown>)[key]);
    }
  }
};

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

const _userConditions: string[] = [];
const _toPath = (specifier: string): string => specifier.startsWith("file:") ? (_builtinExports("url") as { fileURLToPath: (u: string) => string }).fileURLToPath(specifier) : specifier;
const _toUrl = (path: string): string => (_builtinExports("url") as { pathToFileURL: (p: string) => URL }).pathToFileURL(path).href;
const _dirname = (path: string): string => path.slice(0, Math.max(path.lastIndexOf("/"), 1));

/// The file of a module, without the query that makes two modules of one file.
const _importConditions = (): string[] => ["node", "import", "module-sync", "node-addons", ..._userConditions];
const _resolveImport = (specifier: string, from: string, conditions = _importConditions()): { path: string; query: string } => {
  const cut = /^(?:\.{0,2}\/|file:)/.test(specifier) ? specifier.search(/[?#]/) : -1;
  const query = cut < 0 ? "" : specifier.slice(cut), name = cut < 0 ? specifier : specifier.slice(0, cut);
  if (/^(?!file:)[a-z][a-z0-9+.-]+:/i.test(name)) {
    throw Object.assign(new Error(`Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. Received protocol '${name.slice(0, name.indexOf(":") + 1)}'`), { code: "ERR_UNSUPPORTED_ESM_URL_SCHEME" });
  }
  const path = _askModule("resolve", name.startsWith("file:") ? _toPath(name) : name.startsWith("#") ? name : decodeURIComponent(name), from, true, conditions, []);
  return { path, query };
};

const _looksLikeModule = (source: string): boolean => /^\s*(?:import\b(?!\s*\()|export\b)|\bimport\.meta\b|^\s*(?:(?:const|let|var)\s[^=]+=\s*)?(?:for\s+)?await\b/m.test(source);
/// Whether it takes a compiler to run it.
const _isTypeScript = (path: string): boolean => /\.(?:[mc]?ts|[jt]sx)$/.test(path);
/// The JavaScript in a text. A first line that says what runs it is no code.
const _toCode = (text: string, path: string, isTypeScript = _isTypeScript(path), format = isTypeScript ? _askModule("format", path) : ""): string => {
  const code = text.replace(/^\uFEFF?#!/, "//");
  return isTypeScript ? _askModule("transform", code, path, format || (_looksLikeModule(code) ? "module" : "commonjs")) : code;
};
const _codeOf = (path: string): string => _toCode(_readFile(path), path);

/// "module", "commonjs", "json", "wasm" or "addon". A `.js` file of which no package.json says what it is counts as a
/// module if it is one and no program of the other kind.
const _formats = new Map<string, string>();
const _formatOf = (path: string, code: () => string): string => {
  const known = _formats.get(path);
  if (known) return known;
  const format = _askModule("format", path) || _formatOfCode(code(), path);
  _formats.set(path, format);
  return format;
};
const _formatOfCode = (code: string, path: string): string => {
  if (_looksLikeModule(code)) try { __ps_compile(code, path, _wrapped); } catch { return "module"; }
  return "commonjs";
};

const _importMeta = (path: string, url: string): object => Object.assign(Object.create(null), {
  dirname: _dirname(path), filename: path, main: path === _mainPath,
  resolve: (specifier: string) => {
    if (_resolveHooks.length > 0) return _resolveWithHooks(specifier, { parentURL: url, importAttributes: {}, conditions: _importConditions() }, _resolveUrl).url;
    const name = _builtinOf(specifier);
    if (name !== null) return `node:${name}`;
    const found = _resolveImport(specifier, path);
    return _toUrl(found.path) + found.query;
  },
  url,
});
let _mainPath = "";

/// The module that `specifier` means in the file `from`, which has an URL of its own if it is no plain file.
const _importedFrom = (from: string, url?: string) => (specifier: string, isJson: boolean): ModuleRecord => {
  if (_resolveHooks.length > 0 || _loadHooks.length > 0) return _hookedModule(specifier, url ?? _toUrl(from), isJson);
  if (specifier.startsWith("data:")) return _dataModule(specifier);
  const name = _builtinOf(specifier);
  if (name !== null) return _builtin(name);
  const { path, query } = _resolveImport(specifier, from);
  return _fileModule(path, query, isJson);
};
const _importInto = (from: string, url?: string): unknown => _dynamicImport(_importedFrom(from, url));

// ---------------------------------------------------------------------------
// With hooks: everything goes by URLs, and a module need not be a file
// ---------------------------------------------------------------------------

const _scheme = (url: string): string => /^[a-z][a-z0-9+.-]+:/i.exec(url)?.[0].toLowerCase() ?? "";
const _attributes = (isJson: boolean): Record<string, string> => Object.assign(Object.create(null), isJson ? { type: "json" } : {});
/// The format of a file as far as its name and package.json say it.
const _namedFormat = (path: string): string | undefined => {
  const format = _askModule("format", path);
  return format === "" ? undefined : _isTypeScript(path) ? `${format}-typescript` : format;
};
/// What happens after all hooks: where an `import` leads.
const _resolveUrl = (specifier: string, { parentURL, conditions }: ResolveContext): Resolved => {
  if (specifier.startsWith("data:")) return { url: specifier };
  const name = _builtinOf(specifier);
  if (name !== null) return { url: `node:${name}`, format: "builtin" };
  const scheme = _scheme(specifier);
  if (scheme !== "" && scheme !== "file:") return { url: specifier };
  if (parentURL && _scheme(parentURL) !== "file:" && /^\.{0,2}\//.test(specifier)) return { url: new URL(specifier, parentURL).href };
  const { path, query } = _resolveImport(specifier, parentURL?.startsWith("file:") ? _toPath(parentURL.replace(/[?#].*$/, "")) : `${_cwd}/_`, conditions);
  return { url: _toUrl(path) + query, format: _namedFormat(path) };
};
const _loadUrl = (url: string, { format }: LoadContext): Loaded => {
  const { Buffer } = _builtinExports("buffer") as { Buffer: { from: (text: string, encoding?: string) => Uint8Array } };
  if (url.startsWith("node:")) return { format: "builtin", source: null };
  if (url.startsWith("data:")) {
    const { type, text } = _dataOf(url), format = { "text/javascript": "module", "application/json": "json" }[type];
    if (format === undefined) throw _unknownFormat(type, url);
    return { format, source: Buffer.from(text) };
  }
  if (!url.startsWith("file:")) throw _wrongScheme(url);
  const path = _toPath(url.replace(/[?#].*$/, "")), text = _readFile(path);
  const found = format ?? _namedFormat(path);
  return { format: found ?? _formatOf(path, () => _toCode(text, path)) + (_isTypeScript(path) ? "-typescript" : ""), source: Buffer.from(text) };
};
const _unknownFormat = (format: string | undefined, url: string): Error =>
  Object.assign(new TypeError(`Unknown module format: ${format} for URL ${url}`), { code: "ERR_UNKNOWN_MODULE_FORMAT" });
const _wrongScheme = (url: string): Error =>
  Object.assign(new Error(`Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. Received protocol '${_scheme(url)}'`), { code: "ERR_UNSUPPORTED_ESM_URL_SCHEME" });

/// What the hooks made of a file, for the one that is about to load it.
const _given = new Map<string, { format: string; code: string }>();
const _codeAt = (url: string, file: string, context: LoadContext, last: (url: string, context: LoadContext) => Loaded): { format: string; code: string } => {
  const known = _given.get(file);
  if (known) { _given.delete(file); return known; }
  const { format, source } = _loadWithHooks(url, context, last);
  const text = typeof source === "string" ? source : source ? new TextDecoder().decode(source as Uint8Array) : url.startsWith("node:") ? "" : _readFile(file);
  const isScript = /^(?:module|commonjs|typescript)/.test(format ?? "commonjs");
  const code = isScript ? _toCode(text, file, (format ?? "").endsWith("typescript"), (format ?? "").replace(/-?typescript$/, "")) : text;
  return { format: format && format !== "typescript" ? format.replace(/-(?:typescript|sync)$/, "") : _formatOfCode(code, file), code };
};

const _hookedModule = (specifier: string, parentURL: string | undefined, isJson: boolean): ModuleRecord => {
  const conditions = _importConditions(), importAttributes = _attributes(isJson);
  const found = _resolveWithHooks(specifier, { parentURL, importAttributes, conditions }, _resolveUrl);
  return _moduleAt(found.url, found.format ?? undefined, found.importAttributes ?? importAttributes);
};
const _moduleAt = (url: string, named: string | undefined, importAttributes: Record<string, string>): ModuleRecord => {
  const isFile = url.startsWith("file:"), isBuiltin = url.startsWith("node:"), cut = url.search(/[?#]/);
  if (isBuiltin && _loadHooks.length === 0) return _builtin(_builtinOf(url)!);
  const path = isFile ? _toPath(cut < 0 ? url : url.slice(0, cut)) : url;
  const key = isBuiltin ? `instead of ${url}` : isFile && cut >= 0 ? path + url.slice(cut) : path;
  const known = _records.get(key);
  if (known) return known;
  const { format, code } = _codeAt(url, path, { format: named, importAttributes, conditions: _importConditions() }, _loadUrl);
  if (format === "builtin") return _builtin(_builtinOf(url)!);
  if (format === "module") {
    const meta = isFile ? _importMeta(path, url) : Object.assign(Object.create(null), { url });
    return _sourceModule(url, code, path, meta, _importInto(path, url), _importedFrom(path, url), _addRecord(key));
  }
  if (format === "json" && importAttributes.type !== "json") throw _needsAttribute(url);
  if (format !== "commonjs" && format !== "json") throw _unknownFormat(format, url);
  const record = format === "json" ? _madeModule(url, ["default"], (set) => { set("default", _jsonIn(code, path)); }) : _commonModule(path, code, url);
  _records.set(key, record);
  return record;
};
const _needsAttribute = (url: string): Error => Object.assign(new TypeError(`Module "${url}" needs an import attribute of "type: json"`), { code: "ERR_IMPORT_ATTRIBUTE_MISSING" });

const _fileModule = (path: string, query: string, isJson: boolean): ModuleRecord => {
  if (_loadHooks.length > 0) return _moduleAt(_scheme(path) ? path : _toUrl(path) + query, undefined, _attributes(isJson));
  const key = path + query, known = _records.get(key);
  if (known) return known;
  let text: string | undefined;
  const code = (): string => text ??= _codeOf(path);
  const format = _formatOf(path, code);
  if (format === "json" && !isJson) throw _needsAttribute(_toUrl(path));
  if (format === "module") {
    const url = _toUrl(path) + query;
    return _sourceModule(url, code(), path, _importMeta(path, url), _importInto(path), _importedFrom(path), _addRecord(key));
  }
  if (format === "wasm") throw Object.assign(new Error(`Importing '${path}' is not supported by Bless`), { code: "ERR_NOT_SUPPORTED" });
  const record = format === "json" ? _madeModule(_toUrl(path), ["default"], (set) => { set("default", _parseJson(path)); }) : _commonModule(path, code());
  _records.set(key, record);
  return record;
};

const _dataOf = (url: string): { type: string; text: string } => {
  const [, type = "", base64, data] = /^data:([^,;]*)(?:;[^,;]*?)*?(;base64)?,([^]*)$/.exec(url) ?? [];
  return { type, text: base64 ? new TextDecoder().decode(Uint8Array.fromBase64(decodeURIComponent(data))) : decodeURIComponent(data ?? "") };
};
const _dataModule = (url: string): ModuleRecord => {
  const known = _records.get(url);
  if (known) return known;
  const { type, text } = _dataOf(url);
  if (type === "text/javascript") return _sourceModule(url, text, url, Object.assign(Object.create(null), { url }), _importInto("/", url), _importedFrom("/", url), _addRecord(url));
  if (type !== "application/json") throw _unknownFormat(type, url);
  const record = _madeModule(url, ["default"], (set) => { set("default", JSON.parse(text)); });
  _records.set(url, record);
  return record;
};

const _parseJson = (path: string): unknown => _jsonIn(_readFile(path), path);
const _jsonIn = (text: string, path: string): unknown => {
  try { return JSON.parse(text.replace(/^\uFEFF/, "")); } catch (e) {
    if (e instanceof SyntaxError) e.message = `${path}: ${e.message}`;
    throw e;
  }
};

// ---------------------------------------------------------------------------
// CommonJS
// ---------------------------------------------------------------------------

type Require = ((name: string) => unknown) & Record<string, unknown>;
interface CommonModule {
  id: string;
  path: string;
  exports: unknown;
  parent: CommonModule | null | undefined;
  filename: string | null;
  loaded: boolean;
  children: CommonModule[];
  paths: string[];
  require: (name: string) => unknown;
  load: (file: string) => void;
  _compile: (code: string, file: string, format?: string) => unknown;
}
type Extension = (module: CommonModule, file: string) => void;
interface ModuleClass {
  new (id?: string, parent?: CommonModule | null): CommonModule;
  prototype: CommonModule;
  _cache: Record<string, CommonModule | undefined>;
  _extensions: Record<string, Extension>;
  _load: (request: string, parent: CommonModule | null, isMain?: boolean) => unknown;
  _resolveFilename: (request: string, parent: CommonModule | null | undefined, isMain?: boolean, options?: { paths?: string[]; conditions?: string[] }) => string;
  _nodeModulePaths: (from: string) => string[];
  [name: string]: unknown;
}

/// What a file finds around it, as the parameters of the function that Node wraps it in.
const _wrapped = ["exports", "require", "module", "__filename", "__dirname"];

const _Module = function Module(this: CommonModule, id = "", parent?: CommonModule | null): void {
  this.id = id;
  this.path = _dirname(id);
  this.exports = {};
  Object.defineProperty(this, "parent", { value: parent, writable: true, enumerable: false, configurable: true });
  this.filename = null;
  this.loaded = false;
  this.children = [];
  parent?.children.push(this);
} as unknown as ModuleClass;
_Module._cache = Object.create(null);
// For `createRequire`.
_Module._requireFor = (module: CommonModule): Require => _requireFor(module);

_Module._nodeModulePaths = (from) => {
  const paths: string[] = [];
  // The name that a hook gave is no folder.
  if (!from.startsWith("/")) return paths;
  for (let dir = from; ; dir = _dirname(dir)) {
    if (!dir.endsWith("/node_modules")) paths.push(dir === "/" ? "/node_modules" : `${dir}/node_modules`);
    if (dir === "/") return paths;
  }
};

// Tools that change how modules are found look at these.
_Module._initPaths = () => {};
_Module._stat = (path: string): number => { const found = __bless_file(null, "stat", path, true); return !Array.isArray(found) ? -2 : found[0] === "dir" ? 1 : 0; };
_Module._resolveLookupPaths = (request: string, parent?: CommonModule | null): string[] | null =>
  _builtinOf(request) !== null ? null : /^\.\.?(?:\/|$)/.test(request) ? [parent?.filename ? _dirname(parent.filename) : "."] : [...parent?.paths ?? []];
_Module._findPath = (request: string, paths?: string[] | null): string | false => {
  for (const dir of request.startsWith("/") ? [""] : paths ?? []) {
    try { return _askModule("resolve", dir === "" ? request : `${dir}/${request}`, `${_cwd}/_`, false, _requireConditions(), Object.keys(_Module._extensions)); } catch { /* the next one */ }
  }
  return false;
};
_Module._preloadModules = (requests: string[] = []) => { const from = new _Module(`${_cwd}/_`); from.filename = from.id; for (const name of requests) from.require(name); };

const _requireConditions = (): string[] => ["node", "require", "module-sync", "node-addons", ..._userConditions];
_Module._resolveFilename = (request, parent, _isMain, options) => {
  const name = _builtinOf(request);
  if (name !== null) return request;
  const extensions = Object.keys(_Module._extensions);
  const froms = options?.paths?.map((dir) => `${dir}/_`) ?? [parent?.filename ?? parent?.id ?? `${_cwd}/_`];
  const errors: unknown[] = [];
  for (const from of froms) {
    try { return _askModule("resolve", _toPath(request), from.startsWith("/") ? from : `${_cwd}/_`, false, options?.conditions ?? _requireConditions(), extensions); } catch (e) { errors.push(e); }
  }
  // A folder of NODE_PATH, for a package that is nowhere else.
  if (!/^(?:\.{0,2}\/|\.{1,2}$|#|file:)/.test(request)) for (const dir of _Module.globalPaths as string[]) {
    try { return _askModule("resolve", `${dir}/${request}`, `${dir}/_`, false, options?.conditions ?? _requireConditions(), extensions); } catch { /* the next one */ }
  }
  throw errors[0];
};
_Module.globalPaths = [];

_Module._load = (request, parent, isMain) => {
  if (_resolveHooks.length > 0) {
    const { url } = _resolveWithHooks(request, { parentURL: parent?.filename ? _urlOf(parent.filename) : undefined, importAttributes: {}, conditions: _requireConditions() }, (specifier, { parentURL, conditions }) => {
      const name = _builtinOf(specifier);
      if (name !== null) return { url: `node:${name}`, format: "builtin" };
      const from = parent?.filename && parentURL !== _urlOf(parent.filename) && parentURL ? _moduleFor(_toPath(parentURL)) : parent;
      const file = _Module._resolveFilename(specifier, from, isMain, { conditions });
      return { url: _urlOf(file), format: _scheme(file) ? undefined : _namedFormat(file) };
    });
    return url.startsWith("node:") ? _requireBuiltin(_builtinOf(url)!, parent) : _loadFile(url.startsWith("file:") ? _toPath(url.replace(/[?#].*$/, "")) : url, parent, isMain, url);
  }
  const name = _builtinOf(request);
  if (name !== null) return _requireBuiltin(name, parent);
  return _loadFile(_Module._resolveFilename(request, parent, isMain), parent, isMain);
};
/// Hooks may put something else in the place of a module of Node.
const _requireBuiltin = (name: string, parent: CommonModule | null): unknown => {
  if (_loadHooks.length === 0) return _builtinExports(name);
  const url = `node:${name}`;
  if (!_Module._cache[url]) {
    const found = _codeAt(url, url, { format: "builtin", importAttributes: {}, conditions: _requireConditions() }, _loadUrl);
    if (found.format === "builtin") return _builtinExports(name);
    _given.set(url, found);
  }
  return _loadFile(url, parent, false, url);
};
/// The URL of what a module of CommonJS has as its name, which need not be a file if hooks had their part in it.
const _urlOf = (file: string): string => file.startsWith("/") ? _toUrl(file) : file;
const _moduleFor = (file: string): CommonModule => Object.assign(new _Module(file), { filename: file, paths: _Module._nodeModulePaths(_dirname(file)) });
const _urls = new WeakMap<CommonModule, string>();
const _loadFile = (file: string, parent: CommonModule | null, isMain?: boolean, url?: string): unknown => {
  const known = _Module._cache[file];
  if (known) {
    if (parent && !parent.children.includes(known)) parent.children.push(known);
    return known.exports;
  }
  const module = new _Module(file, parent);
  if (url) _urls.set(module, url);
  if (isMain) {
    module.id = ".";
    _mainModule = module;
    _setMain(module);
  }
  _Module._cache[file] = module;
  let failed = true;
  try {
    module.load(file);
    failed = false;
  } finally {
    // The next one that asks gets to see the error too.
    if (failed) delete _Module._cache[file];
  }
  return module.exports;
};
let _mainModule: CommonModule | undefined;

_Module.prototype.require = function (this: CommonModule, name: string): unknown {
  if (typeof name !== "string") throw Object.assign(new TypeError(`The "id" argument must be of type string. Received ${name === null ? "null" : typeof name}`), { code: "ERR_INVALID_ARG_TYPE" });
  if (name === "") throw Object.assign(new TypeError("The argument 'id' must be a non-empty string. Received ''"), { code: "ERR_INVALID_ARG_VALUE" });
  return _Module._load(name, this);
};
_Module.prototype.load = function (this: CommonModule, file: string): void {
  this.filename ??= file;
  this.paths = _Module._nodeModulePaths(_dirname(file));
  const base = file.slice(file.lastIndexOf("/") + 1);
  let end = ".js";
  for (let at = base.indexOf(".", 1); at >= 0; at = base.indexOf(".", at + 1)) if (_Module._extensions[base.slice(at)]) { end = base.slice(at); break; }
  _Module._extensions[end](this, file);
  this.loaded = true;
};
_Module.prototype._compile = function (this: CommonModule, code: string, file: string, format?: string): unknown {
  if (format === "module") return _requireModule(this, file);
  const [unit] = __ps_compile(code.replace(/^#!/, "//"), file, _wrapped) as [Unit];
  const require = _requireFor(this);
  const values = [this.exports, require, this, file, _dirname(file)];
  __ps_cell_set(unit, 0, _importInto(file));
  values.forEach((value, i) => { __ps_cell_set(unit, i + 1, value); });
  return unit.apply(this.exports, values);
};

/// `require` of an ES module, which must not wait for anything.
const _requireModule = (module: CommonModule, file: string, code?: string): void => {
  if (code !== undefined) _given.set(file, { format: "module", code });
  const record = _fileModule(file, "", false);
  _link(record);
  if (_evaluate(record)) {
    throw Object.assign(new Error("require() cannot be used on an ESM graph with top-level await. Use import() instead."), { code: "ERR_REQUIRE_ASYNC_MODULE" });
  }
  const namespace = _namespaceOf(record) as Record<string, unknown>;
  module.exports = "module.exports" in namespace ? namespace["module.exports"] : namespace;
};

const _hookedCode = (module: CommonModule, file: string): { format: string; code: string } => {
  const isFile = file.startsWith("/");
  const context = { format: isFile ? _namedFormat(file) : undefined, importAttributes: {}, conditions: _requireConditions() };
  return _codeAt(_urls.get(module) ?? _urlOf(file), file, context, (url, { format }) => {
    // It may be another one by now.
    if (!url.startsWith("file:")) throw _wrongScheme(url);
    return { format, source: _readFile(_toPath(url.replace(/[?#].*$/, ""))) };
  });
};
const _runScript: Extension = (module, file) => {
  if (_loadHooks.length > 0 || _given.has(file)) {
    const { format, code } = _hookedCode(module, file);
    if (format === "module") _requireModule(module, file, code);
    else if (format === "json") module.exports = _jsonIn(code, file);
    else module._compile(code, file);
    return;
  }
  let text: string | undefined;
  const code = (): string => text ??= _codeOf(file);
  if (_formatOf(file, code) === "module") _requireModule(module, file);
  else module._compile(code(), file);
};
_Module._extensions = Object.assign(Object.create(null), {
  ".js": _runScript,
  ".json": (module: CommonModule, file: string) => { module.exports = _loadHooks.length > 0 ? _jsonIn(_hookedCode(module, file).code, file) : _parseJson(file); },
  ".node": (module: CommonModule, file: string) => {
    if (file.endsWith("/nub-native.node")) { module.exports = _builtinExports("internal/nub"); return; }
    throw Object.assign(new Error(`${file}: Bless does not load native addons. Many packages have a variant in WebAssembly.`), { code: "ERR_DLOPEN_FAILED" });
  },
  ".ts": _runScript, ".cts": _runScript, ".mts": _runScript,
} satisfies Record<string, Extension>);

const _requireFor = (module: CommonModule): Require => {
  const require = function (name: string): unknown { return module.require(name); } as Require;
  const resolve = (request: string, options?: { paths?: string[] }): string => _Module._resolveFilename(request, module, false, options);
  resolve.paths = (request: string): string[] | null => _builtinSet.has(request.replace(/^node:/, "")) ? null : /^\.\.?(?:\/|$)/.test(request) ? [module.path] : module.paths;
  return Object.assign(require, { resolve, main: _mainModule, extensions: _Module._extensions, cache: _Module._cache });
};

/// The names that a file of CommonJS most likely exports, from its text: an `import` has to know them before it runs.
const _guessExports = (code: string, path: string, seen = new Set<string>()): string[] => {
  const names = new Set<string>();
  seen.add(path);
  // All that another file has, as compilers of TypeScript write it.
  for (const [, request] of code.matchAll(/(?:\b__export(?:Star)?\(|\bmodule\.exports\s*=\s*|\.\.\.)require\(\s*["']([^"']+)["']\s*\)/g)) {
    try {
      const from = _Module._resolveFilename(request, _moduleFor(path), false);
      if (!seen.has(from) && /\.c?js$/.test(from)) for (const name of _guessExports(_readFile(from), from, seen)) names.add(name);
    } catch { /* It says so itself when it runs. */ }
  }
  for (const [, dot, quoted] of code.matchAll(/\bexports\s*(?:\.\s*([\w$]+)|\[\s*["']([^"']+)["']\s*\])\s*=(?!=)/g)) names.add(dot ?? quoted);
  // A getter that does more than to return something may have an effect: that one Node does not see either.
  for (const [, name] of code.matchAll(/\bdefineProperty\(\s*(?:module\.)?exports\s*,\s*["']([^"']+)["']\s*,\s*\{\s*(?:(?:enumerable\s*:\s*(?:true|!0)\s*,\s*)?value\s*:|enumerable\s*:\s*(?:true|!0)\s*,\s*get\b[^{]*\{\s*return\s+[A-Za-z_$][\w$]*(?:\s*\.\s*[\w$]+|\s*\[\s*["'][^"']+["']\s*\])?\s*;?\s*\})/g)) names.add(name);
  const literal = /\bmodule\.exports\s*=\s*\{([^{}]*)\}/.exec(code)?.[1];
  for (const part of literal?.split(",") ?? []) {
    const name = /^\s*(?:["']([^"']+)["']|([\w$]+))\s*(?::|$|\()/.exec(part);
    if (name) names.add(name[1] ?? name[2]);
  }
  names.delete("__esModule");
  names.delete("default");
  return [...names];
};

const _has = (exports: unknown, name: string): boolean => exports !== null && exports !== undefined && name in Object(exports);
/// A file of CommonJS for those that import it.
const _commonModule = (path: string, code: string, url?: string): ModuleRecord => {
  const loaded = _Module._cache[path]?.loaded ? _Module._cache[path].exports : undefined;
  const names = loaded && typeof loaded === "object" ? Object.keys(loaded).filter((name) => name !== "default") : _guessExports(code, path);
  let exports: Record<string, unknown> | undefined;
  const run = (): Record<string, unknown> => {
    if (exports !== undefined) return exports;
    if (url === undefined) return exports = _Module._load(path, null) as Record<string, unknown>;
    if (!_Module._cache[path]) _given.set(path, { format: "commonjs", code });
    return exports = _loadFile(path, null, false, url) as Record<string, unknown>;
  };
  const valueOf = (name: string): unknown => { const from = run(); return from === null || from === undefined ? undefined : from[name]; };
  const record = _madeModule(url ?? _toUrl(path), [...new Set([...names, "module.exports", "default"])], (set) => {
    for (const name of names) set(name, valueOf(name));
    set("default", run());
    set("module.exports", run());
    for (const name of promised) {
      if (!_has(run(), name)) throw new SyntaxError(`The requested module '${url ?? _toUrl(path)}' does not provide an export named '${name}'`);
      set(name, valueOf(name));
    }
  });
  // It must not run before those that are imported in front of it, so what it does not have is said when it has run.
  const promised: string[] = [];
  record.late = (name, isSure) => {
    const cells = __ps_cells(1) as Unit;
    if (isSure || exports !== undefined) {
      if (!_has(run(), name)) return undefined;
      __ps_cell_set(cells, 0, valueOf(name));
    } else promised.push(name);
    record.names.set(name, [cells, 0]);
    return [cells, 0];
  };
  return record;
};
