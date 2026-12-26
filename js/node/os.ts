// `node:os`: implemented in Blood (pkg/bless/src/lib/os.blood).
import process from "node:process";

type Ask = (...args: unknown[]) => unknown;
const _os = __ps_lib("node/os", undefined, process) as unknown as Record<string, Ask> & { EOL: string; devNull: string; constants: Record<string, unknown> };
export const {
  EOL, devNull, constants, availableParallelism, arch, cpus, endianness, freemem, getPriority, homedir, hostname, loadavg, machine, networkInterfaces, platform, release, setPriority, tmpdir, totalmem, type, uptime, userInfo, version,
} = _os;
export default _os;
