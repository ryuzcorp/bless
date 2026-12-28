// `node:http` of the command. What it does is in Blood: pkg/bless/src/lib/http.blood and those beside it.
import { Buffer } from "node:buffer";
import { host } from "node:internal/network";
import { connect } from "node:net";
import { addAbortSignal, Readable, Writable } from "node:stream";
import { urlToHttpOptions } from "node:url";
import { invalidArgType, outOfRange } from "node:internal/errors";

type Function = (...args: unknown[]) => unknown;
type Class = new (...args: unknown[]) => Record<string, unknown>;
interface Native extends Record<string, unknown> {
  Agent: Class; ClientRequest: Class; IncomingMessage: Class; OutgoingMessage: Class; Server: Class; ServerResponse: Class;
  request: Function; get: Function; validateHeaderName: Function; validateHeaderValue: Function;
  isValidHeaderName: (name: unknown) => boolean; isValidHeaderValue: (value: unknown) => boolean;
  METHODS: string[]; STATUS_CODES: Record<string, string>;
}

let _agent: unknown;
export const native = __ps_lib("http", undefined, Object.assign(host, {
  Readable, Writable, addAbortSignal, connect,
  agent: () => module.globalAgent,
  bytesOf: (text: string, encoding?: unknown) => Buffer.from(text, (typeof encoding === "string" ? encoding : undefined) as never),
  base64Of: (text: string) => Buffer.from(text).toString("base64"),
  urlOptions: (url: string | URL) => urlToHttpOptions(typeof url === "string" ? new URL(url) : url),
})) as Native;

export const { Agent, ClientRequest, IncomingMessage, OutgoingMessage, Server, ServerResponse, request, get, METHODS, STATUS_CODES, validateHeaderName, validateHeaderValue, isValidHeaderName, isValidHeaderValue } = native;
export const createServer = (...args: unknown[]): unknown => new Server(...args);
export const maxHeaderSize = 16384;
export const setMaxIdleHTTPParsers = (max: number): void => {
  if (typeof max !== "number") throw invalidArgType("max", "of type number", max);
  if (!(max >= 1)) throw outOfRange("max", ">= 1", max);
};
const { CloseEvent, MessageEvent } = globalThis as unknown as Record<string, unknown>;
export { CloseEvent, MessageEvent };

const module = {
  Agent, ClientRequest, IncomingMessage, OutgoingMessage, Server, ServerResponse, request, get, METHODS, STATUS_CODES, validateHeaderName, validateHeaderValue,
  isValidHeaderName, isValidHeaderValue, createServer, maxHeaderSize, setMaxIdleHTTPParsers, CloseEvent, MessageEvent,
  get globalAgent(): unknown { return _agent ??= new Agent({ keepAlive: true, scheduling: "lifo", timeout: 5000 }); },
  set globalAgent(agent: unknown) { _agent = agent; },
};
export const globalAgent = module.globalAgent;
export default module;
