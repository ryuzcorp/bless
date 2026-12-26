// Processes, spawnSync, and sockets over pipes: in Blood (pkg/bless/src/lib/pipe.blood).
import "node:net";
import type { Socket } from "node:net";
import { host } from "node:internal/network";

export interface Stdio { type: string; fd?: number; handle?: { fd: number }; ipc?: boolean }
export interface SpawnOptions { file: string; args: string[]; envPairs?: string[]; cwd?: string; detached?: boolean; uid?: number | null; gid?: number | null; stdio: Stdio[] }
interface SyncOptions extends SpawnOptions { timeout?: number; maxBuffer?: number; killSignal?: number; stdio: (Stdio & { input?: Uint8Array })[] }
interface SyncResult { pid: number; status: number | null; signal: string | null; output: (Uint8Array | null)[] | null; error?: number }

export interface NativeProcess {
  pid: number | undefined;
  onexit: ((code: number, signal: string | undefined) => void) | null;
  spawn(options: SpawnOptions): number;
  kill(signal: number): number;
  ref(): void;
  unref(): void;
  close(): void;
}

interface Native {
  Process: new () => NativeProcess;
  spawnSync: (options: SyncOptions) => SyncResult;
  pipeSocket: (fd: number, readable: boolean, writable: boolean, start?: boolean) => Socket;
}

export const { Process, spawnSync, pipeSocket } = __ps_lib("node/process", undefined, host) as Native;
