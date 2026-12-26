// `node:child_process`: implemented in Blood (pkg/bless/src/lib/process_spawn.blood).
import { Buffer } from "node:buffer";
import { addAbortListener } from "node:events";
import { ChildProcess } from "node:internal/child_process";
import { host } from "node:internal/network";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

interface Native {
  _forkChild: (fd: number, serializationMode: string) => void;
  ChildProcess: typeof ChildProcess;
  exec: (...args: unknown[]) => unknown;
  execFile: (...args: unknown[]) => unknown;
  execFileSync: (...args: unknown[]) => unknown;
  execSync: (...args: unknown[]) => unknown;
  fork: (...args: unknown[]) => unknown;
  spawn: (...args: unknown[]) => unknown;
  spawnSync: (...args: unknown[]) => unknown;
}

const _cp = __ps_lib("node/child_process", undefined, Object.assign(host, {
  ChildProcess,
  addAbortListener,
  fileURLToPath,
  promisifyCustom: promisify.custom,
  isEncoding: (enc: unknown) => typeof enc === "string" && Buffer.isEncoding(enc),
  bufferFrom: (input: string, enc?: string) => Buffer.from(input, enc),
  bufferConcat: (chunks: Uint8Array[]) => Buffer.concat(chunks),
  byteLength: (chunk: string, enc: string) => Buffer.byteLength(chunk, enc),
  envKeys: (env: Record<string, unknown>) => { const out: string[] = []; for (const k in env) out.push(k); return out; },
})) as Native;

export const { _forkChild, exec, execFile, execFileSync, execSync, fork, spawn, spawnSync } = _cp;
export { ChildProcess };
export default _cp;
