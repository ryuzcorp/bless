// `node:internal/child_process`: implemented in Blood (pkg/bless/src/lib/process_child.blood, process_channel.blood).
import { channel as diagnosticsChannel } from "node:diagnostics_channel";
import EventEmitter from "node:events";
import "node:net";
import { host } from "node:internal/network";
import { inspect } from "node:internal/inspect";

interface Native {
  ChildProcess: new () => Record<string, unknown>;
  Channel: new () => Record<string, unknown>;
  kChannelHandle: symbol;
  setupChannel: (target: unknown, channel: unknown, serializationMode: string) => unknown;
  getValidStdio: (stdio: unknown, sync: boolean) => { stdio: unknown[]; ipc: unknown; ipcFd: number | undefined };
  stdioStringToArray: (stdio: string, channel?: string) => unknown[];
  spawnSync: (options: Record<string, unknown>) => Record<string, unknown>;
}

export const {
  ChildProcess, Channel, kChannelHandle, setupChannel, getValidStdio, stdioStringToArray, spawnSync,
} = __ps_lib("node/internal/child_process", undefined, Object.assign(host, {
  EventEmitter, inspect, childProcessChannel: diagnosticsChannel("child_process"),
})) as Native;
