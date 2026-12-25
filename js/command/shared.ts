/// For js/command/node/internal/threads.ts.
const _ports = {
  stateOf: _portState, newState: _newState, newPort: _newPort, pass: _pass, prototype: MessagePort.prototype,
  setTurn: (inTurn: (run: () => void) => void): void => { _cloneHost.inTurn = inTurn; },
};

const { SharedArrayBuffer: _SharedArrayBuffer, Atomics: _Atomics } = __ps_lib("shared", undefined, (ms: number) => { __bless_system("sleep", ms); }) as Record<string, unknown>;
