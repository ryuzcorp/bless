// The three standard streams of a process: implemented in Blood (pkg/bless/src/lib/stdio.blood).
import "node:net";
import { host } from "node:internal/network";
import { Writable } from "node:stream";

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
