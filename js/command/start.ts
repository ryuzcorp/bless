// Starts the program, runs its timers, and says what becomes of an error that nobody catches.

interface Started { args: string[]; env: Record<string, string>; cwd: string; execPath: string; argv0: string; isNode: boolean; arch: string; pid: number }
interface Emitter { emit: (name: string, ...args: unknown[]) => boolean; listenerCount: (name: string) => number }
type CommandProcess = Emitter & Record<string, unknown> & { exitCode: number | string | undefined };

const _VERSION = "0.1.0";
const _HELP = `Usage: bless [options] FILE [arguments]
       bless [options] -e CODE [arguments]

Runs a program with the modules of Node that Bless has.

  -e, --eval CODE        run CODE instead of a file
  -p, --print CODE       the same, and print what it comes to
  -r, --require MODULE   load a module first
  --import MODULE        the same with import
  -C, --conditions NAME  also use this condition of a package's "exports"
  --input-type TYPE      what CODE is: "module", which it is anyway, or "commonjs"
  -v, --version          print the version
  -h, --help             print this
`;

let _cwd = "/";
let _process: CommandProcess;
let _capture: ((e: unknown) => void) | null = null;
/// Timers that ran since the last `beforeExit`, which is heard once for every time that everything is done.
let _wasIdle = false;
/// js/command/node/internal/threads.ts, if this process is a worker.
let _threads: { begin: (fd: number) => { file: string; code?: string; argv: string[]; pid: number; began: number }; fail: (error: unknown) => void } | null = null;
let _main: Promise<unknown> | undefined, _isMainDone = false, _isModuleMain = false;

const _write = (fd: 1 | 2, text: string): void => {
  const answer = __bless_file(new TextEncoder().encode(text), "writeFile", fd);
  // Whoever read our output has gone: there is nobody left to work for.
  if (_isRefusal(answer) && answer.code === "EPIPE") __bless_system("exit", 0);
};
const _setMain = (module: CommonModule): void => { _process.mainModule = module; };

const _exitCode = (): number => Number(_process.exitCode ?? 0) & 255;
let _isExiting = false;
const _exit = (code?: unknown): never => {
  if (code !== undefined && code !== null) _process.exitCode = code as number;
  if (!_isExiting) {
    _isExiting = true;
    _process.emit("exit", _exitCode());
  }
  __bless_system("exit", _exitCode());
  throw new Error("unreachable");
};

/// An error that nobody caught ends the program, unless it listens for those.
const _uncaught = (error: unknown, origin = "uncaughtException"): void => {
  // A fault of Bless's own.
  if (!_process) { _write(2, `${(error as Error).stack}\n`); __bless_system("exit", 70); }
  if (_capture) { _capture(error); return; }
  try {
    _process.emit("uncaughtExceptionMonitor", error, origin);
    if (_process.emit("uncaughtException", error, origin)) return;
  } catch (e) { error = e; }
  if (_threads) {
    _threads.fail(error);
    _process.exitCode = 1;
    _exit();
  }
  const { inspect } = _builtinExports("util") as { inspect: (v: unknown) => string };
  let text: string;
  try {
    text = error instanceof Error ? _where(error) + inspect(error) : `Uncaught:\n${inspect(error)}`;
  } catch { text = String(error); }
  _write(2, `${text}\n\nBless v${_VERSION}\n`);
  _process.exitCode = 1;
  _exit();
};
/// The line that an error comes from, above it.
const _where = (error: Error): string => {
  const [, file, line, column] = /\n\s+at (?:.*\()?(\/[^\n]*?):(\d+):(\d+)\)?/.exec(String(error.stack)) ?? [];
  if (!file) return "";
  try {
    const text = _readFile(file).split("\n")[Number(line) - 1];
    return text.length > 500 ? `${file}:${line}\n` : `${file}:${line}\n${text}\n${text.slice(0, Number(column) - 1).replace(/\S/g, " ")}^\n\n`;
  } catch { return ""; }
};
_listenerFailed = (error) => { _nextTick(() => { throw error; }); };
const _guarded = (run: () => void): void => { try { run(); } catch (e) { _uncaught(e); } };

// ---------------------------------------------------------------------------
// `process.nextTick`: what it is given runs before every promise that is settled already
// ---------------------------------------------------------------------------

const _ticks: (() => void)[] = [];
let _ticksDone = 0;
const _nextTick = (run: unknown, ...args: unknown[]): void => {
  if (typeof run !== "function") throw Object.assign(new TypeError(`The "callback" argument must be of type function. Received ${run === null ? "null" : typeof run}`), { code: "ERR_INVALID_ARG_TYPE" });
  if (_isExiting) return;
  const context = __ps_async_ctx_get();
  _ticks.push(() => {
    const before = __ps_async_ctx_swap(context);
    try { Reflect.apply(run, undefined, args); } finally { __ps_async_ctx_swap(before); }
  });
};
const _runTicks = (): boolean => {
  const isAny = _ticks.length > 0;
  // They may add others.
  while (_ticksDone < _ticks.length) {
    const next = _ticks[_ticksDone++];
    // Taking each from the front would move all that wait behind it.
    if (_ticksDone > 500 && _ticksDone * 2 > _ticks.length) { _ticks.splice(0, _ticksDone); _ticksDone = 0; }
    _guarded(next);
  }
  _ticks.length = _ticksDone = 0;
  return isAny;
};

_eventsHost.abortWords = "This operation was aborted";
_timerHost.ref = (id, isAwaited) => { __bless_system("ref", id, isAwaited); };
const _timer = (id: number): void => { _wasIdle = false; _guarded(() => { _fireTimer({ id }); }); _runTicks(); };
/// After the promises. Whether they, or what this does about them, may have left something to do at once.
const _settle = (): boolean => {
  if (_runTicks()) return true;
  for (const [promise, reason] of __ps_rejections()) _guarded(() => {
    if (_process.emit("unhandledRejection", reason, promise)) return;
    if (reason instanceof Error) return _uncaught(reason, "unhandledRejection");
    const { inspect } = _builtinExports("util") as { inspect: (v: unknown) => string };
    const error = new Error(`This error originated either by throwing inside of an async function without a catch block, or by rejecting a promise which was not handled with .catch(). The promise rejected with the reason "${inspect(reason)}".`);
    _uncaught(Object.assign(error, { code: "ERR_UNHANDLED_REJECTION" }), "unhandledRejection");
  });
  return _runTicks();
};
/// Nothing is left to do: the exit code, or null if the program was given the chance to find something.
const _idle = (): number | null => {
  if (!_wasIdle) {
    _wasIdle = true;
    _guarded(() => { _process.emit("beforeExit", _exitCode()); });
    _runTicks();
    return null;
  }
  if (_main && !_isMainDone && _process.exitCode === undefined) {
    _write(2, "Warning: Detected unsettled top-level await\n");
    _process.exitCode = 13;
  }
  _isExiting = true;
  _guarded(() => { _process.emit("exit", _exitCode()); });
  return _exitCode();
};

/// The options before the program, and what is left for it.
const _wanted: Record<string, boolean> = {};
const _noOptions = () => ({ code: undefined as string | undefined, isPrinted: false, inputType: "", requires: [] as string[], imports: [] as string[], own: [] as string[], rest: [] as string[] });
/// The words of NODE_OPTIONS, where quotes keep one together.
const _wordsOf = (text: string): string[] =>
  [...text.matchAll(/(?:"(?:[^"\\]|\\.)*"|[^\s"])+/g)].map(([word]) => word.replace(/"((?:[^"\\]|\\.)*)"/g, (_, inner: string) => inner.replace(/\\(.)/g, "$1")));
/// What `process.allowedNodeEnvironmentFlags` has, and so what a tool may put into NODE_OPTIONS.
const _FLAGS = ["--require", "-r", "--import", "--conditions", "-C", "--input-type", "--no-warnings", "--no-deprecation", "--trace-warnings", "--enable-source-maps", "--disable-warning", "--stack-trace-limit", "--max-old-space-size"];
const _optionsOf = (args: string[], isNode: boolean, isFromEnvironment = false) => {
  const options = _noOptions(), rest = [...args];
  const refuse = (text: string): never => { _write(2, `bless: ${text}\n`); __bless_system("exit", 9); throw new Error("unreachable"); };
  while (rest.length > 0 && rest[0].startsWith("-") && rest[0] !== "-") {
    const [given] = rest.splice(0, 1);
    options.own.push(given);
    if (given === "--") break;
    const equals = given.startsWith("--") ? given.indexOf("=") : -1;
    const name = equals < 0 ? given : given.slice(0, equals);
    const value = (): string => {
      if (equals >= 0) return given.slice(equals + 1);
      if (rest.length === 0) refuse(`${name} requires an argument`);
      options.own.push(rest[0]);
      return rest.shift()!;
    };
    if (name === "-v" || name === "--version") { _write(1, `${isNode ? (_builtinExports("process") as { version: string }).version : `v${_VERSION}`}\n`); __bless_system("exit", 0); }
    else if (name === "-h" || name === "--help") { _write(1, _HELP); __bless_system("exit", 0); }
    else if (name === "-e" || name === "--eval") options.code = value();
    else if (name === "-p" || name === "--print" || name === "-pe") { options.code = value(); options.isPrinted = true; }
    else if (name === "-r" || name === "--require") options.requires.push(value());
    else if (name === "--import") options.imports.push(value());
    else if (name === "-C" || name === "--conditions") _userConditions.push(value());
    else if (name === "--input-type") options.inputType = value();
    else if (name === "--no-warnings") _wanted.noWarnings = true;
    else if (name === "--no-deprecation") _wanted.noDeprecation = true;
    else if (name === "--trace-warnings") _wanted.traceWarnings = true;
    // They ask for what Bless does anyway, or are about warnings that it does not have.
    else if (!/^--(?:disable-warning|enable-source-maps|experimental-[\w-]+|no-experimental-[\w-]+|trace-[\w-]+|js-[\w-]+|harmony[\w-]*|stack-trace-limit|max-old-space-size)$/.test(name) && !isFromEnvironment) refuse(`bad option: ${name}`);
  }
  return { ...options, rest };
};

const _emitWarning = (warning: unknown, options?: unknown, code?: unknown): void => {
  const given = typeof options === "string" ? { type: options, code } : (options ?? {}) as { type?: string; code?: unknown; detail?: string };
  if (typeof warning !== "string" && !(warning instanceof Error)) throw Object.assign(new TypeError(`The "warning" argument must be of type string or an instance of Error. Received ${typeof warning}`), { code: "ERR_INVALID_ARG_TYPE" });
  const made = warning instanceof Error ? warning : Object.assign(new Error(warning), { name: String(given.type ?? "Warning"), ...(given.code === undefined || typeof given.code === "function" ? {} : { code: given.code }), ...(given.detail === undefined ? {} : { detail: given.detail }) });
  if (made.name === "DeprecationWarning" && _process.noDeprecation) return;
  _nextTick(() => {
    if (!_process.noWarnings) {
      const { code: about, detail } = made as { code?: unknown; detail?: string };
      _write(2, `(bless:${_process.pid}) ${about === undefined ? "" : `[${about}] `}${_process.traceWarnings ? made.stack : `${made.name}: ${made.message}`}${detail === undefined ? "" : `\n${detail}`}\n`);
    }
    _process.emit("warning", made);
  });
};

/// The environment has texts only, whatever is put into it.
const _environment = (env: Record<string, string>): Record<string, string> => new Proxy(env, {
  set(target, name, value) {
    if (typeof name === "symbol" || typeof value === "symbol") throw new TypeError("Cannot convert a Symbol value to a string");
    target[name] = String(value);
    return true;
  },
  defineProperty(target, name, { value, configurable, enumerable, writable, get, set }) {
    if (get || set || !configurable || !enumerable || !writable) {
      throw Object.assign(new TypeError("'process.env' only accepts a configurable, writable, and enumerable data descriptor"), { code: "ERR_INVALID_OBJECT_DEFINE_PROPERTY" });
    }
    target[name as string] = String(value);
    return true;
  },
});

/// A tool that takes this for its Node, through a link of that name, starts it again by that name.
const _execPath = ({ argv0, execPath, env }: Started): string => {
  if (!/(?:^|\/)node$/.test(argv0)) return execPath;
  if (argv0.includes("/")) return _normalized(argv0.startsWith("/") ? argv0 : `${_cwd}/${argv0}`);
  const dir = (env.PATH ?? "").split(":").find((dir) => dir.startsWith("/") && _isFile(`${dir}/node`));
  return dir === undefined ? execPath : `${dir}/node`;
};
const _isFile = (path: string): boolean => Array.isArray(__bless_file(null, "status", path, true));

const _prepare = ({ env, execPath, argv0, arch, pid }: Started): void => {
  _process = _builtinExports("process") as CommandProcess;
  Object.assign(_process, {
    ..._wanted, ...__ps_lib("node/os/host", undefined, __bless_system) as object, env: _environment(env), execPath, argv0, arch, pid, title: "bless",
    openStdin: () => (_process.stdin as { resume: () => unknown }).resume(),
    cwd: () => _cwd,
    chdir: (to: string) => {
      const answer = __bless_file(null, "realpath", to.startsWith("/") ? to : `${_cwd}/${to}`);
      if (_isRefusal(answer)) throw Object.assign(new Error(`${answer.code}: no such file or directory, chdir ${_cwd} -> '${to}'`), { code: answer.code, syscall: "chdir", path: _cwd, dest: to });
      _cwd = answer as string;
    },
    exit: _exit, reallyExit: _exit, nextTick: _nextTick, emitWarning: _emitWarning,
    abort: () => { __bless_system("exit", 134); },
    kill: (to: number, signal: string | number = "SIGTERM") => {
      const signals = (_builtinExports("os") as { constants: { signals: Record<string, number> } }).constants.signals;
      const number = typeof signal === "number" ? signal : signals[signal];
      if (number === undefined) throw Object.assign(new TypeError(`Unknown signal: ${signal}`), { code: "ERR_UNKNOWN_SIGNAL" });
      if (__bless_system("kill", to, number) !== true) throw Object.assign(new Error("kill ESRCH"), { code: "ESRCH", syscall: "kill" });
      return true;
    },
    getBuiltinModule: (name: string) => { try { const found = _builtinOf(name); return found === null ? undefined : _builtinExports(found); } catch { return undefined; } },
    hrtime: Object.assign((since?: [number, number]): [number, number] => {
      const [now] = __bless_system("clock") as [number];
      const at: [number, number] = [Math.floor(now / 1e9), now % 1e9];
      if (!since) return at;
      const nanos = at[1] - since[1];
      return nanos < 0 ? [at[0] - since[0] - 1, nanos + 1e9] : [at[0] - since[0], nanos];
    }, { bigint: () => BigInt((__bless_system("clock") as [number])[0]) }),
    uptime: () => ((__bless_system("clock") as [number])[0] - _startedAt) / 1e9,
    setUncaughtExceptionCaptureCallback: (handler: ((e: unknown) => void) | null) => { _capture = handler; },
    hasUncaughtExceptionCaptureCallback: () => _capture !== null,
    allowedNodeEnvironmentFlags: new Set(_FLAGS),
  });
  (_process.versions as Record<string, string>).bless = _VERSION;
  const timers = _builtinExports("timers") as Record<string, unknown>;
  const { Buffer } = _builtinExports("buffer") as Record<string, unknown>;
  _defineGlobals({
    eval, process: _process, Buffer, SharedArrayBuffer: _SharedArrayBuffer, Atomics: _Atomics, global: _globalThis, console: _builtinExports("console"),
    setTimeout: timers.setTimeout, setInterval: timers.setInterval, setImmediate: timers.setImmediate,
    clearTimeout: timers.clearTimeout, clearInterval: timers.clearInterval, clearImmediate: timers.clearImmediate,
  });
  Object.defineProperty(_globalThis, Symbol.toStringTag, { value: "global", configurable: true });
  Object.defineProperty(_process, Symbol.toStringTag, { value: "process", writable: true });
  const stream = _builtinExports("internal/stdio") as { stdin: unknown; stdout: unknown; stderr: unknown };
  Object.defineProperties(_process, Object.getOwnPropertyDescriptors(stream));
  // How Node shows them, and its errors.
  __ps_lib("url/globals", undefined, () => (_builtinExports("internal/inspect") as { inspect: unknown }).inspect);
  // Most programs start without them.
  const lazy = {
    performance: "perf_hooks", PerformanceEntry: "perf_hooks", PerformanceMark: "perf_hooks", PerformanceMeasure: "perf_hooks", PerformanceObserver: "perf_hooks", PerformanceObserverEntryList: "perf_hooks",
    MessageChannel: "internal/threads", MessagePort: "internal/threads", BroadcastChannel: "internal/threads",
    fetch: "internal/fetch", Request: "internal/fetch", Response: "internal/fetch",
  };
  for (const [name, from] of Object.entries(lazy)) {
    const plain = _globalThis[name], set = (value: unknown): void => { Object.defineProperty(_globalThis, name, { value, writable: true, enumerable: false, configurable: true }); };
    Object.defineProperty(_globalThis, name, {
      get() {
        // Loading it gives the ports what they have in Node.
        const value = (_builtinExports(from) as Record<string, unknown>)[name] ?? plain;
        set(value);
        return value;
      },
      set, enumerable: false, configurable: true,
    });
  }
};
/// On the clock that only goes on, and on that of the day. A worker has the beginning of its program.
let [_startedAt, _startedOn] = __bless_system("clock") as [ns: number, ofTheDay: number];

/// The name of code that was given as an option, as if it were a file where the program was started.
const _EVAL = "[eval]";
/// Whether the VM takes it, with the names of a file around it.
const _compiles = (code: string): boolean => { try { __ps_compile(code, _EVAL, _wrapped); return true; } catch { return false; } };
/// `inputType` is empty if the code itself has to say what it is.
const _runCode = (given: string, isPrinted: boolean, inputType: string): Promise<unknown> | undefined => {
  const from = `${_cwd}/${_EVAL}`;
  let code = _evalText = given;
  if (!_compiles(code)) {
    // It may have types in it, and is told of its own mistakes if not.
    const stripped = __bless_module("transform", code, _EVAL, inputType === "" && !_looksLikeModule(code) ? "commonjs" : inputType);
    if (typeof stripped === "string") code = stripped;
  }
  let isModule = inputType === "module";
  if (inputType === "" && _looksLikeModule(code)) isModule = !_compiles(code);
  for (const name of _builtinNames) {
    if (/^\w+$/.test(name) && !(name in globalThis)) {
      Object.defineProperty(globalThis, name, { get: () => _builtinExports(name), set(value: unknown) { Object.defineProperty(globalThis, name, { value, writable: true }); }, configurable: true, enumerable: false });
    }
  }
  if (isModule) {
    const record = _sourceModule(`file://${from}`, code, from, _importMeta(from, `file://${from}`), _importInto(from), _importedFrom(from), _addRecord(from));
    _link(record);
    return _evaluate(record);
  }
  const module = new _Module(from);
  Object.assign(module, { filename: from, paths: _Module._nodeModulePaths(_cwd) });
  // The names of a file, although this is a script: so it may declare them anew.
  Object.assign(globalThis, { require: _requireFor(module), module, exports: module.exports, __filename: _EVAL, __dirname: "." });
  const [unit] = __ps_compile(code, _EVAL, 0) as [Unit];
  __ps_cell_set(unit, 0, _importInto(from));
  const value = unit.call(globalThis);
  if (isPrinted) (_builtinExports("console") as Console).log(value);
  return undefined;
};
interface Console { log: (...values: unknown[]) => void }

const _runFile = (name: string): Promise<unknown> | undefined => {
  if (name.startsWith("data:")) return _dynamicImport(_importedFrom(`${_cwd}/_`))(name);
  _mainPath = _Module._resolveFilename(name.startsWith("/") ? name : `./${name}`, null, true);
  if (_resolveHooks.length > 0 || _loadHooks.length > 0) return _runHooked(_toUrl(_mainPath));
  let text: string | undefined;
  const code = (): string => text ??= _codeOf(_mainPath);
  if (/\.(?:[cm]?[jt]s|[jt]sx)$/.test(_mainPath) && _formatOf(_mainPath, code) === "module") {
    _isModuleMain = true;
    const record = _fileModule(_mainPath, "", false);
    _link(record);
    return _evaluate(record);
  }
  // Through the property, which a module loaded before may have replaced.
  _Module._load(_mainPath, null, true);
  return undefined;
};

const _runHooked = (specifier: string): Promise<unknown> | undefined => {
  const conditions = _importConditions(), importAttributes = _attributes(false);
  const { url, format } = _resolveWithHooks(specifier, { parentURL: undefined, importAttributes, conditions }, _resolveUrl);
  const path = url.startsWith("file:") ? _toPath(url.replace(/[?#].*$/, "")) : url;
  const found = _codeAt(url, path, { format: format ?? undefined, importAttributes, conditions }, _loadUrl);
  _given.set(path, found);
  if (found.format !== "module") { _loadFile(path, null, true, url); return undefined; }
  _isModuleMain = true;
  const record = _moduleAt(url, "module", importAttributes);
  _link(record);
  return _evaluate(record);
};

const _start = (started: Started): void => {
  _cwd = started.cwd;
  started.execPath = _execPath(started);
  const options = _optionsOf(started.args, started.isNode), { NODE_OPTIONS: more } = started.env;
  if (more) {
    const { requires, imports, inputType } = _optionsOf(_wordsOf(more), false, true);
    options.requires.unshift(...requires);
    options.imports.unshift(...imports);
    options.inputType ||= inputType;
  }
  // A program is an ES module, unless it is one for Node. What is printed is the value of a script.
  if (!started.isNode && !options.isPrinted && started.env.BLESS_WORKER === undefined) options.inputType ||= "module";
  _guarded(() => {
    _prepare(started);
    (_builtinExports("internal/path") as { where: { cwd: () => string } }).where.cwd = () => _cwd;
    const { NODE_CHANNEL_FD: channel, NODE_CHANNEL_SERIALIZATION_MODE: mode, BLESS_WORKER: link } = started.env;
    if (link !== undefined) {
      delete (_process.env as Record<string, string>).BLESS_WORKER;
      _threads = _builtinExports("internal/threads") as NonNullable<typeof _threads>;
      const { file, code, argv, pid, began } = _threads.begin(Number(link));
      _startedAt -= _startedOn - began;
      _startedOn = began;
      options.code = code;
      options.rest = [file, ...argv];
      const refuse = (name: string) => (): never => {
        throw Object.assign(new TypeError(`process.${name}() is not supported in workers`), { code: "ERR_WORKER_UNSUPPORTED_OPERATION" });
      };
      Object.assign(_process, { pid, chdir: refuse("chdir"), abort: refuse("abort") });
    }
    // Without a file, and for `-`, the program is what comes in.
    if (options.code === undefined && (options.rest[0] === "-" || options.rest.length === 0 && __bless_file(null, "isTerminal", 0) !== true)) {
      options.rest.shift();
      options.code = (_builtinExports("fs") as { readFileSync: (fd: number, encoding: string) => string }).readFileSync(0, "utf8");
    }
    const [file, ...args] = options.rest;
    _process.execArgv = options.own;
    if (options.code === undefined && file === undefined) { _write(2, _HELP); __bless_system("exit", 9); }
    _process.argv = [started.execPath, ...(options.code === undefined ? [file.startsWith("/") || file.startsWith("data:") ? file : _normalized(`${_cwd}/${file}`), ...args] : options.rest)];
    _listenForSignals();
    _Module.globalPaths = (started.env.NODE_PATH ?? "").split(":").filter(Boolean);
    // This is a child of `fork`, which has a channel to it.
    if (channel !== undefined) {
      const env = _process.env as Record<string, string>;
      delete env.NODE_CHANNEL_FD;
      delete env.NODE_CHANNEL_SERIALIZATION_MODE;
      (_builtinExports("child_process") as { _forkChild: (fd: number, mode: string) => void })._forkChild(Number(channel), mode);
    }
    const run = (): Promise<unknown> | undefined => options.code === undefined ? _runFile(file) : _runCode(options.code, options.isPrinted, options.inputType);
    const before = new _Module(`${_cwd}/_`);
    before.filename = `${_cwd}/_`;
    for (const name of options.requires) before.require(name);
    if (options.imports.length > 0) {
      const load = _dynamicImport(_importedFrom(`${_cwd}/_`));
      _main = (async () => { for (const name of options.imports) await load(name); await run(); })();
    } else _main = run();
    _main?.then(() => { _isMainDone = true; }, (e: unknown) => { _uncaught(e); });
  });
  // An ES module runs as part of a promise, so the others come first.
  if (!_isModuleMain) _runTicks();
};
const _normalized = (path: string): string => (_builtinExports("path") as { normalize: (p: string) => string }).normalize(path);
