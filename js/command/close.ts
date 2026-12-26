_defineIntl();
/// What pkg/command/main.blood calls.
const _entry = __ps_lib("command/program", undefined, {
  defineGlobals: _defineGlobals,
  eventsHost: _eventsHost,
  timersHost: _timerHost,
  shared: { SharedArrayBuffer: _SharedArrayBuffer, Atomics: _Atomics },
  ports: _ports,
  encode: _encode,
  decode: _decode,
  events: _events,
}) as {
  start: (started: unknown) => Promise<void>;
  timer: (id: number) => Promise<void>;
  settle: () => Promise<boolean>;
  idle: () => Promise<number | null>;
  ready: (fd: number, readable: boolean, writable: boolean) => Promise<void>;
  ended: (pid: number, code: number, signal: number) => Promise<void>;
  signal: (number: number) => Promise<void>;
  happened: (run: () => void) => void;
};
