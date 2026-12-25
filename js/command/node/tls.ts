// `node:tls` of the command. What it does is in Blood: pkg/bless/src/lib/tls.blood.
import "node:net";
import { type Server as NetServer, type Socket as NetSocket } from "node:net";

export interface TLSSocket extends NetSocket { authorized: boolean; alpnProtocol: string | false | null; servername?: string }
interface Native {
  TLSSocket: new (socket?: NetSocket, options?: object) => TLSSocket;
  Server: new (...args: unknown[]) => NetServer;
  connect: (...args: unknown[]) => TLSSocket;
  createSecureContext: (options?: object) => { context: object };
  checkServerIdentity: (host: string, certificate: object) => Error | undefined;
  getCiphers: () => string[];
}
const _native = __ps_lib("tls") as Native;
export const { TLSSocket, Server, connect, createSecureContext, checkServerIdentity, getCiphers } = _native;
export const createServer = (...args: unknown[]): NetServer => new Server(...args);
export const DEFAULT_MIN_VERSION = "TLSv1.2", DEFAULT_MAX_VERSION = "TLSv1.3", DEFAULT_ECDH_CURVE = "auto", DEFAULT_CIPHERS = getCiphers().join(":").toUpperCase();
export const CLIENT_RENEG_LIMIT = 3, CLIENT_RENEG_WINDOW = 600;
export const rootCertificates: readonly string[] = Object.freeze([]);
export default { ..._native, createServer, DEFAULT_MIN_VERSION, DEFAULT_MAX_VERSION, DEFAULT_ECDH_CURVE, DEFAULT_CIPHERS, CLIENT_RENEG_LIMIT, CLIENT_RENEG_WINDOW, rootCertificates };
