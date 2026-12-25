// What else may happen than a timer: other processes, their pipes, and signals. See pkg/command/processes.blood.

const _watched = new Map<number, (readable: boolean, writable: boolean) => void>();
const _children = new Map<number, (code: number, signal: number) => void>();
const _events = {
  /// `run` hears when a descriptor can be read or written. The program goes on for as long as one is awaited.
  watch(fd: number, readable: boolean, writable: boolean, isAwaited: boolean, run: (readable: boolean, writable: boolean) => void): void {
    __bless_process(null, "watch", fd, readable, writable, isAwaited);
    if (readable || writable) _watched.set(fd, run); else _watched.delete(fd);
  },
  unwatch(fd: number): void { __bless_process(null, "watch", fd, false, false, false); _watched.delete(fd); },
  /// `run` hears once how a child has ended.
  child(pid: number, run: (code: number, signal: number) => void): void { _children.set(pid, run); },
};

const _happened = (run: () => void): void => { _wasIdle = false; _guarded(run); _runTicks(); };
const _ready_ = (fd: number, readable: boolean, writable: boolean): void => { _happened(() => { _watched.get(fd)?.(readable, writable); }); };
const _ended = (pid: number, code: number, signal: number): void => {
  const run = _children.get(pid);
  _children.delete(pid);
  if (run) _happened(() => { run(code, signal); });
};

/// The signals that the program listens for. All others do what they always do.
const _signalNames = ["SIGINT", "SIGTERM", "SIGHUP", "SIGQUIT", "SIGUSR1", "SIGUSR2"];
const _listenForSignals = (): void => {
  const tell = (added?: string): void => {
    __bless_process(null, "signals", _signalNames.filter((name) => name === added || _process.listenerCount(name) > 0));
  };
  const on = _process.on as (event: string, run: (name: string) => void) => void;
  on.call(_process, "newListener", (name: string) => { if (_signalNames.includes(name) && _process.listenerCount(name) === 0) tell(name); });
  on.call(_process, "removeListener", (name: string) => { if (_signalNames.includes(name)) tell(); });
};
const _signalled = (number: number): void => {
  const { signals } = _builtinExports("internal/system") as { signals: Record<string, number> };
  const name = _signalNames.find((name) => signals[name] === number)!;
  _happened(() => { _process.emit(name, name, number); });
};
