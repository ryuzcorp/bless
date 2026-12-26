// `console`: implemented in Blood (pkg/bless/src/lib/console.blood).
const _console = __ps_lib("command/console") as { Console: unknown };
export const { Console } = _console;
export default _console;
