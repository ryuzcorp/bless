// `node:process`: pkg/bless/src/lib/process_node.blood. It extends the class of `node:events`, which has to be there first.
import "node:events";

declare const require: (name: string) => unknown;
const _proc = __ps_lib("process", undefined, (name: string) => require(name)) as Record<string, unknown>;
export const {
  Process, version, versions, platform, arch, release, argv, argv0, execPath, execArgv, pid, ppid, title,
  env, exitCode, connected, debugPort, noDeprecation, throwDeprecation, traceDeprecation, features,
  report, config, moduleLoadList, domain, stdout, stderr, stdin, nextTick, hrtime, uptime, memoryUsage,
  resourceUsage, cwd, umask, getuid, getgid, geteuid, getegid, getgroups, emitWarning, getBuiltinModule,
  binding, dlopen, cpuUsage, kill, threadCpuUsage, ref, unref, sourceMapsEnabled,
  abort, allowedNodeEnvironmentFlags, availableMemory, chdir, constrainedMemory, execve, exit, finalization,
  getActiveResourcesInfo, hasUncaughtExceptionCaptureCallback, initgroups, loadEnvFile, openStdin, reallyExit,
  setSourceMapsEnabled, setUncaughtExceptionCaptureCallback, setegid, seteuid, setgid, setgroups, setuid,
} = _proc;
export default _proc.default;
