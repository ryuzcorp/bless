// Other processes, their pipes, and signals: implemented in Blood (pkg/bless/src/lib/process_events.blood).
const _happened = (run: () => void): void => { (_entry as unknown as { happened: (run: () => void) => void }).happened(run); };
interface CmdEvents {
  events: {
    watch(fd: number, readable: boolean, writable: boolean, isAwaited: boolean, run: (readable: boolean, writable: boolean) => void): void;
    unwatch(fd: number): void;
    child(pid: number, run: (code: number, signal: number) => void): void;
  };
  ready(fd: number, readable: boolean, writable: boolean): void;
  ended(pid: number, code: number, signal: number): void;
  listenForSignals(): void;
  signalled(number: number): void;
}
const { events: _events, ready: _ready_, ended: _ended, listenForSignals: _listenForSignals, signalled: _signalled } = __ps_lib("command/events", undefined, {
  ask: __bless_process, happened: _happened,
}) as CmdEvents;
