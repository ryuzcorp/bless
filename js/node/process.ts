// `node:process`: implemented in Blood (pkg/bless/src/lib/process_node.blood).
import { EventEmitter } from "node:events";

void EventEmitter;
const _proc = __ps_lib("process") as Record<string, unknown>;
export const {
  Process, version, versions, platform, arch, release, argv, argv0, execPath, execArgv, pid, ppid, title,
  env, exitCode, connected, debugPort, noDeprecation, throwDeprecation, traceDeprecation, features,
  report, config, moduleLoadList, domain, stdout, stderr, stdin, nextTick, hrtime, uptime, memoryUsage,
  resourceUsage, cwd, umask, getuid, getgid, geteuid, getegid, getgroups, emitWarning, getBuiltinModule,
  binding, dlopen, cpuUsage, kill,
} = _proc;
export default _proc.default;
