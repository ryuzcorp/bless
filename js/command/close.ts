_defineIntl((name) => _namespaceOf(_ready(name)));
/// What pkg/command/main.blood calls. The files of the runtime are one function, which ends with this.
/// Each answers with a promise, because the host then runs everything that waits for one before it goes on.
const _entry = {
  start: async (started: Started) => { _start(started); }, timer: async (id: number) => { _timer(id); }, settle: async () => _settle(), idle: async () => _idle(),
  ready: async (fd: number, readable: boolean, writable: boolean) => { _ready_(fd, readable, writable); },
  ended: async (pid: number, code: number, signal: number) => { _ended(pid, code, signal); }, signal: async (number: number) => { _signalled(number); },
};
