// `node:net` of the command. What it does is in Blood: pkg/bless/src/lib/net.blood.
import { lookup } from "node:dns";
import { EventEmitter } from "node:events";
import { BlockList, isIP, isIPv4, isIPv6, SocketAddress } from "node:internal/addresses";
import { invalidArgType, outOfRange } from "node:internal/errors";
import { host } from "node:internal/network";
import { Duplex } from "node:stream";

export { BlockList, isIP, isIPv4, isIPv6, SocketAddress };

export interface Socket extends Duplex {
  connecting: boolean;
  readonly remoteAddress?: string;
  readonly remotePort?: number;
  setTimeout: (ms: number, listener?: () => void) => this;
  setNoDelay: (on?: boolean) => this;
  setKeepAlive: (on?: boolean, delay?: number) => this;
  ref: () => this;
  unref: () => this;
}
export interface Server extends EventEmitter {
  readonly listening: boolean;
  listen: (...args: unknown[]) => this;
  close: (done?: (error?: Error) => void) => this;
  address: () => string | { address: string; family: string; port: number } | null;
}
interface Native {
  Socket: new (options?: object) => Socket;
  Server: new (...args: unknown[]) => Server;
  connect: (...args: unknown[]) => Socket;
}
export const { Socket, Server, connect } = __ps_lib("net", undefined, Object.assign(host, { Duplex, EventEmitter, lookup })) as Native;
export const Stream = Socket;
export const createConnection = connect;
export const createServer = (...args: unknown[]): Server => new Server(...args);

let _family = true, _patience = 250;
export const getDefaultAutoSelectFamily = (): boolean => _family;
export const setDefaultAutoSelectFamily = (value: boolean): void => {
  if (typeof value !== "boolean") throw invalidArgType("value", "of type boolean", value);
  _family = value;
};
export const getDefaultAutoSelectFamilyAttemptTimeout = (): number => _patience;
export const setDefaultAutoSelectFamilyAttemptTimeout = (value: number): void => {
  if (typeof value !== "number") throw invalidArgType("value", "of type number", value);
  if (!(value >= 1 && value <= 2147483647)) throw outOfRange("value", ">= 1 && <= 2147483647", value);
  host.patience = _patience = Math.max(10, value);
};

export default {
  BlockList, connect, createConnection, createServer, getDefaultAutoSelectFamily, getDefaultAutoSelectFamilyAttemptTimeout, isIP, isIPv4, isIPv6,
  Server, setDefaultAutoSelectFamily, setDefaultAutoSelectFamilyAttemptTimeout, Socket, SocketAddress, Stream,
};
