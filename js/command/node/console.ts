// `console`: implemented in Blood (pkg/bless/src/lib/console.blood).
const _console = __ps_lib("command/console") as Record<string, unknown>;
export const {
  Console, assert, clear, context, count, countReset, createTask, debug, dir, dirxml, error, group, groupCollapsed, groupEnd,
  info, log, profile, profileEnd, table, time, timeEnd, timeLog, timeStamp, trace, warn,
} = _console;
export default _console;
