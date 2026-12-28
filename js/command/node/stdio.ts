// The three standard streams of a process: implemented in Blood (pkg/bless/src/lib/stdio.blood).
//
// `node:net` is not imported: its sockets load when a program first asks for them, not at every start.
import { host } from "node:internal/network";
/// Only `Writable`, not the whole `node:stream`: the rest of the streams loads when a program first asks for them.
import { Writable } from "node:internal/stream_writable";

interface Native {
  stdin: unknown;
  stdout: unknown;
  stderr: unknown;
  getColorDepth: (env?: Record<string, string | undefined>) => number;
  hasColors: (count?: unknown, env?: Record<string, string | undefined>) => boolean;
}

const _stdio = __ps_lib("node/stdio", undefined, Object.assign(host, { Writable, file: __bless_file })) as Native;
export const { getColorDepth, hasColors } = _stdio;
export default _stdio;
