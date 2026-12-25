// `node:worker_threads` for a program that has one thread: everything that a library asks to find out where it runs.
const _refuse = (what: string): never => {
  throw Object.assign(new Error(`${what} is not supported by Bless`), { code: "ERR_NOT_SUPPORTED" });
};
export const isMainThread = true;
export const isInternalThread = false;
export const parentPort = null;
export const workerData = null;
export const threadId = 0;
export const threadName = "";
export const resourceLimits = {};
export const SHARE_ENV = Symbol.for("nodejs.worker_threads.SHARE_ENV");
export class Worker { constructor() { _refuse("A worker thread"); } }

const _marked = new WeakSet<object>();
const _mark = (value: unknown): void => { if (value !== null && (typeof value === "object" || typeof value === "function")) _marked.add(value); };
export const markAsUntransferable = _mark;
export const markAsUncloneable = (value: unknown): void => { void value; };
export const isMarkedAsUntransferable = (value: unknown): boolean => value !== null && typeof value === "object" && _marked.has(value);
export const moveMessagePortToContext = (): never => _refuse("moveMessagePortToContext");
export const receiveMessageOnPort = (): never => _refuse("receiveMessageOnPort");
export const postMessageToThread = (): never => _refuse("postMessageToThread");

const _shared = new Map<unknown, unknown>();
export const getEnvironmentData = (key: unknown): unknown => _shared.get(key);
export const setEnvironmentData = (key: unknown, value?: unknown): void => { if (value === undefined) _shared.delete(key); else _shared.set(key, value); };

const _globals = globalThis as unknown as Record<string, unknown>;
export const MessageChannel = _globals.MessageChannel;
export const MessagePort = _globals.MessagePort;
export const BroadcastChannel = _globals.BroadcastChannel ?? class { constructor() { _refuse("BroadcastChannel"); } };
export default {
  isMainThread, isInternalThread, parentPort, workerData, threadId, threadName, resourceLimits, SHARE_ENV, Worker, markAsUntransferable,
  markAsUncloneable, isMarkedAsUntransferable, moveMessagePortToContext, receiveMessageOnPort, postMessageToThread, getEnvironmentData,
  setEnvironmentData, MessageChannel, MessagePort, BroadcastChannel,
};
