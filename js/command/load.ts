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

/// The modules that are made here.
const _made: Record<string, () => Record<string, unknown>> = {
  "async_hooks": () => _ASYNC_HOOKS_MODULE as unknown as Record<string, unknown>,
  "internal/timers": () => ({ setTimeout, setInterval, clearTimeout, setRef: (id: number, on: boolean) => { __bless_system("ref", id, on); } }),
  "internal/command": () => ({ loader: { Module: _Module, exportsOf: _builtinExports, names: _builtinNames, clearUncaught: (handler: ((e: unknown) => void) | null) => { _capture = handler; }, events: _events, cwd: () => _cwd, encode: _encode, decode: _decode, ports: _ports } }),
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
    const find = (specifier: string): ModuleRecord => _builtin(specifier === "cloudflare:sockets" ? "sockets" : specifier.slice(5));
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

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

const _userConditions: string[] = [];
const _toPath = (specifier: string): string => specifier.startsWith("file:") ? (_builtinExports("url") as { fileURLToPath: (u: string) => string }).fileURLToPath(specifier) : specifier;
const _toUrl = (path: string): string => (_builtinExports("url") as { pathToFileURL: (p: string) => URL }).pathToFileURL(path).href;
const _dirname = (path: string): string => path.slice(0, Math.max(path.lastIndexOf("/"), 1));

/// The file of a module, without the query that makes two modules of one file.
const _resolveImport = (specifier: string, from: string): { path: string; query: string } => {
  const cut = /^(?:\.{0,2}\/|file:)/.test(specifier) ? specifier.search(/[?#]/) : -1;
  const query = cut < 0 ? "" : specifier.slice(cut), name = cut < 0 ? specifier : specifier.slice(0, cut);
  if (/^(?!file:)[a-z][a-z0-9+.-]+:/i.test(name)) {
    throw Object.assign(new Error(`Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. Received protocol '${name.slice(0, name.indexOf(":") + 1)}'`), { code: "ERR_UNSUPPORTED_ESM_URL_SCHEME" });
  }
  const path = _askModule("resolve", name.startsWith("file:") ? _toPath(name) : name.startsWith("#") ? name : decodeURIComponent(name), from, true, ["node", "import", "module-sync", "node-addons", ..._userConditions], []);
  return { path, query };
};

const _looksLikeModule = (source: string): boolean => /^\s*(?:import\b(?!\s*\()|export\b)|\bimport\.meta\b|^\s*(?:(?:const|let|var)\s[^=]+=\s*)?(?:for\s+)?await\b/m.test(source);
const _isTypeScript = (path: string): boolean => /\.[mc]?ts$/.test(path);
/// The JavaScript of a file. A first line that says what runs it is no code.
const _codeOf = (path: string): string => {
  const text = _readFile(path).replace(/^\uFEFF?#!/, "//");
  return _isTypeScript(path) ? _askModule("strip", text) : text;
};

/// "module", "commonjs", "json", "wasm" or "addon". A `.js` file of which no package.json says what it is counts as a
/// module if it is one and no program of the other kind.
const _formats = new Map<string, string>();
const _formatOf = (path: string, code: () => string): string => {
  const known = _formats.get(path);
  if (known) return known;
  let format = _askModule("format", path);
  if (format === "") {
    format = "commonjs";
    const text = code();
    if (_looksLikeModule(text)) {
      try { __ps_compile(text, path, _wrapped); } catch { format = "module"; }
    }
  }
  _formats.set(path, format);
  return format;
};

const _importMeta = (path: string, url: string): object => Object.assign(Object.create(null), {
  dirname: _dirname(path), filename: path, main: path === _mainPath,
  resolve: (specifier: string) => {
    const name = _builtinOf(specifier);
    if (name !== null) return `node:${name}`;
    const found = _resolveImport(specifier, path);
    return _toUrl(found.path) + found.query;
  },
  url,
});
let _mainPath = "";

/// The module that `specifier` means in the file `from`.
const _importedFrom = (from: string) => (specifier: string, isJson: boolean): ModuleRecord => {
  if (specifier.startsWith("data:")) return _dataModule(specifier);
  const name = _builtinOf(specifier);
  if (name !== null) return _builtin(name);
  const { path, query } = _resolveImport(specifier, from);
  return _fileModule(path, query, isJson);
};
const _importInto = (from: string): unknown => _dynamicImport(_importedFrom(from));

const _fileModule = (path: string, query: string, isJson: boolean): ModuleRecord => {
  const key = path + query, known = _records.get(key);
  if (known) return known;
  let text: string | undefined;
  const code = (): string => text ??= _codeOf(path);
  const format = _formatOf(path, code);
  if (format === "json" && !isJson) throw Object.assign(new TypeError(`Module "${_toUrl(path)}" needs an import attribute of "type: json"`), { code: "ERR_IMPORT_ATTRIBUTE_MISSING" });
  if (format === "module") {
    const url = _toUrl(path) + query;
    return _sourceModule(url, code(), path, _importMeta(path, url), _importInto(path), _importedFrom(path), _addRecord(key));
  }
  if (format === "wasm") throw Object.assign(new Error(`Importing '${path}' is not supported by Bless`), { code: "ERR_NOT_SUPPORTED" });
  const record = format === "json" ? _madeModule(_toUrl(path), ["default"], (set) => { set("default", _parseJson(path)); }) : _commonModule(path, code());
  _records.set(key, record);
  return record;
};

const _dataModule = (url: string): ModuleRecord => {
  const known = _records.get(url);
  if (known) return known;
  const [, type, base64, data] = /^data:([^,;]*)(?:;[^,;]*?)*?(;base64)?,([^]*)$/.exec(url) ?? [];
  const text = base64 ? new TextDecoder().decode(Uint8Array.fromBase64(decodeURIComponent(data))) : decodeURIComponent(data ?? "");
  if (type === "text/javascript") return _sourceModule(url, text, url, Object.assign(Object.create(null), { url }), _importInto("/"), _importedFrom("/"), _addRecord(url));
  if (type !== "application/json") throw Object.assign(new TypeError(`Unknown module format: ${type} for URL ${url}`), { code: "ERR_UNKNOWN_MODULE_FORMAT" });
  const record = _madeModule(url, ["default"], (set) => { set("default", JSON.parse(text)); });
  _records.set(url, record);
  return record;
};

const _parseJson = (path: string): unknown => {
  try { return JSON.parse(_readFile(path).replace(/^\uFEFF/, "")); } catch (e) {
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
  _resolveFilename: (request: string, parent: CommonModule | null | undefined, isMain?: boolean, options?: { paths?: string[] }) => string;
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
    try { return _askModule("resolve", _toPath(request), from.startsWith("/") ? from : `${_cwd}/_`, false, _requireConditions(), extensions); } catch (e) { errors.push(e); }
  }
  throw errors[0];
};

_Module._load = (request, parent, isMain) => {
  const name = _builtinOf(request);
  if (name !== null) return _builtinExports(name);
  const file = _Module._resolveFilename(request, parent, isMain);
  const known = _Module._cache[file];
  if (known) {
    if (parent && !parent.children.includes(known)) parent.children.push(known);
    return known.exports;
  }
  const module = new _Module(file, parent);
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
const _requireModule = (module: CommonModule, file: string): void => {
  const record = _fileModule(file, "", false);
  _link(record);
  if (_evaluate(record)) {
    throw Object.assign(new Error("require() cannot be used on an ESM graph with top-level await. Use import() instead."), { code: "ERR_REQUIRE_ASYNC_MODULE" });
  }
  const namespace = _namespaceOf(record) as Record<string, unknown>;
  module.exports = "module.exports" in namespace ? namespace["module.exports"] : namespace;
};

const _runScript: Extension = (module, file) => {
  let text: string | undefined;
  const code = (): string => text ??= _codeOf(file);
  if (_formatOf(file, code) === "module") _requireModule(module, file);
  else module._compile(code(), file);
};
_Module._extensions = Object.assign(Object.create(null), {
  ".js": _runScript,
  ".json": (module: CommonModule, file: string) => { module.exports = _parseJson(file); },
  ".node": (_module: CommonModule, file: string) => {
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
/// One that is missed is found when somebody asks for it, which runs the file a little earlier.
const _guessExports = (code: string): string[] => {
  const names = new Set<string>();
  for (const [, dot, quoted] of code.matchAll(/\bexports\s*(?:\.\s*([\w$]+)|\[\s*["']([^"']+)["']\s*\])\s*=(?!=)/g)) names.add(dot ?? quoted);
  for (const [, name] of code.matchAll(/\bdefineProperty\(\s*(?:module\.)?exports\s*,\s*["']([^"']+)["']/g)) names.add(name);
  const literal = /\bmodule\.exports\s*=\s*\{([^{}]*)\}/.exec(code)?.[1];
  for (const part of literal?.split(",") ?? []) {
    const name = /^\s*(?:["']([^"']+)["']|([\w$]+))\s*(?::|$|\()/.exec(part);
    if (name) names.add(name[1] ?? name[2]);
  }
  names.delete("__esModule");
  names.delete("default");
  return [...names];
};

/// A file of CommonJS for those that import it.
const _commonModule = (path: string, code: string): ModuleRecord => {
  const loaded = _Module._cache[path]?.loaded ? _Module._cache[path].exports : undefined;
  const names = loaded && typeof loaded === "object" ? Object.keys(loaded).filter((name) => name !== "default") : _guessExports(code);
  let exports: Record<string, unknown> | undefined;
  const run = (): Record<string, unknown> => exports ??= _Module._load(path, null) as Record<string, unknown>;
  const valueOf = (name: string): unknown => { const from = run(); return from === null || from === undefined ? undefined : from[name]; };
  const record = _madeModule(_toUrl(path), [...new Set([...names, "module.exports", "default"])], (set) => {
    for (const name of names) set(name, valueOf(name));
    set("default", run());
    set("module.exports", run());
  });
  record.late = (name) => {
    const from = run();
    if (from === null || from === undefined || !(name in Object(from))) return undefined;
    const cells = __ps_cells(1) as Unit;
    __ps_cell_set(cells, 0, from[name]);
    record.names.set(name, [cells, 0]);
    return [cells, 0];
  };
  return record;
};
