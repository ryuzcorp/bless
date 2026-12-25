// `node:worker_threads`, see internal/threads.ts.
import EventEmitter from "node:events";
import { setImmediate } from "node:timers";
import { fileURLToPath } from "node:url";
import { codes, validateArray, validateObject, validateString } from "node:internal/codes";
import { loader } from "node:internal/command";
import { Pipe, PipeStream, Process } from "node:internal/pipe";
import { signals } from "node:internal/system";
import { BroadcastChannel, cast, here, join, Link, part, takeMessage } from "node:internal/threads";

declare const process: { env: Record<string, string>; execPath: string; execArgv: string[]; pid: number; stdout: unknown; stderr: unknown; emit: (name: string, ...args: unknown[]) => void };
const _refuse = (what: string): never => {
  throw Object.assign(new Error(`${what} is not supported by Bless`), { code: "ERR_NOT_SUPPORTED" });
};
const _codes = codes as Record<string, new (...args: unknown[]) => Error>;

export const isMainThread = here.port === null;
export const isInternalThread = false;
export const parentPort = here.port;
export const workerData = here.workerData;
export const threadId = here.id;
export const threadName = here.name;
export const resourceLimits = {};
export const SHARE_ENV = Symbol.for("nodejs.worker_threads.SHARE_ENV");

interface WorkerOptions {
  argv?: unknown[]; env?: Record<string, unknown> | symbol; eval?: boolean; execArgv?: string[]; name?: string; workerData?: unknown;
  stdin?: boolean; stdout?: boolean; stderr?: boolean; transferList?: unknown[]; resourceLimits?: Record<string, number>;
}
/// The threads that a thread makes have numbers of their own.
let _made = here.id * 1000;

const _fileOf = (given: unknown, isCode: boolean): string => {
  if (isCode) { validateString(given, "options.eval"); return "[worker eval]"; }
  if (given instanceof URL) {
    if (given.protocol === "data:") return given.href;
    return fileURLToPath(given);
  }
  if (typeof given !== "string") throw new _codes.ERR_INVALID_ARG_TYPE("filename", ["string", "URL"], given);
  if (!/^(?:\/|\.\.?\/)/.test(given)) throw new _codes.ERR_WORKER_PATH(given);
  return given.startsWith("/") ? given : `${loader.cwd()}/${given}`;
};

export class Worker extends EventEmitter {
  threadId: number;
  threadName: string | null;
  resourceLimits = {};
  stdin: PipeStream | null = null;
  stdout: PipeStream;
  stderr: PipeStream;
  readonly performance = { eventLoopUtilization: () => ({ idle: 0, active: 0, utilization: 0 }) };
  #process = new Process();
  #port: MessagePort;
  #ended: Promise<number>;
  constructor(filename: unknown, options: WorkerOptions = {}) {
    super();
    validateObject(options, "options");
    const file = _fileOf(filename, options.eval === true);
    if (options.argv) validateArray(options.argv, "options.argv");
    if (options.execArgv) validateArray(options.execArgv, "options.execArgv");
    if (options.name !== undefined) validateString(options.name, "options.name");
    const { env } = options;
    if (env !== undefined && env !== null && env !== SHARE_ENV && typeof env !== "object") throw new _codes.ERR_INVALID_ARG_TYPE("options.env", ["object", "undefined", "null", "worker_threads.SHARE_ENV"], env);
    const { data, ports } = _handedOver(options.workerData, options.transferList);

    const channel = new Pipe(), [input, output, errors] = [options.stdin === true, true, true].map((isWanted) => isWanted ? new Pipe() : null);
    const failed = this.#process.spawn({
      file: process.execPath, args: [process.execPath, ...options.execArgv ?? process.execArgv.filter((name) => !/^(?:-e|-p|-pe|--eval|--print)$/.test(name)), file],
      envPairs: [...Object.entries(typeof env === "object" && env ? env : process.env).map(([name, value]) => `${name}=${value}`), "BLESS_WORKER=3"],
      stdio: [input ? { type: "pipe", handle: input } : { type: "ignore" }, { type: "pipe", handle: output! }, { type: "pipe", handle: errors! }, { type: "pipe", handle: channel, ipc: true }],
    });
    if (failed) throw new _codes.ERR_WORKER_INIT_FAILED(`the system answered with ${failed}`);
    this.threadId = ++_made;
    this.threadName = options.name ?? "WorkerThread";
    if (input) this.stdin = new PipeStream(input, { readable: false });
    // What it writes goes where we write, unless the program wants to have it.
    const over: Promise<void>[] = [];
    const [stdout, stderr] = [[output, options.stdout, process.stdout], [errors, options.stderr, process.stderr]].map(([pipe, isAsked, to]) => {
      const stream = new PipeStream(pipe as Pipe, { writable: false });
      stream._handle!.unref();
      if (!isAsked) {
        stream.on("data", (part) => { (to as { write: (part: unknown) => void }).write(part); });
        over.push(new Promise((resolve) => { stream.on("close", resolve); }));
      }
      return stream;
    });
    this.stdout = stdout;
    this.stderr = stderr;

    const link = new Link(channel, false);
    this.#port = link.port(1);
    this.#port.on("message", (message) => { this.emit("message", message); });
    this.#port.unref();
    link.onsaid = ({ type, name, data, error, stack }) => {
      if (type === "online") this.emit("online");
      else if (type === "cast") cast(name as string, data, link);
      else if (type === "error") {
        if (error instanceof Error) Object.defineProperty(error, "stack", { value: stack, writable: true, configurable: true });
        setImmediate(() => { this.emit("error", error); });
      }
    };
    join(link);
    link.start();
    link.say({ type: "start", file, code: options.eval ? filename : undefined, argv: (options.argv ?? []).map(String), workerData: data, id: this.threadId, name: this.threadName, pid: process.pid, shared: here.shared }, ports);

    // It is over once it has ended and everything that it said is heard.
    over.push(new Promise((resolve) => { link.onend = resolve; }));
    this.#ended = new Promise((resolve) => {
      this.#process.onexit = (code, signal) => {
        const status = signal === undefined ? code : 1;
        void Promise.all(over).then(() => { setImmediate(() => {
          part(link);
          this.threadId = -1;
          this.threadName = null;
          this.#process.pid = undefined;
          resolve(status);
          this.emit("exit", status);
        }); });
        link.drain();
      };
    });
    process.emit("worker", this);
  }
  postMessage(message: unknown, transfer?: unknown): void { this.#port.postMessage(message, transfer as never); }
  async terminate(): Promise<number | undefined> {
    if (this.#process.pid === undefined) return undefined;
    this.#process.kill(signals.SIGKILL);
    this.#process.ref();
    return this.#ended;
  }
  ref(): void { this.#process.ref(); }
  unref(): void { this.#process.unref(); }
  async getHeapSnapshot(): Promise<never> { return _refuse("getHeapSnapshot"); }
  async getHeapStatistics(): Promise<never> { return _refuse("getHeapStatistics"); }
  async [Symbol.asyncDispose](): Promise<void> { await this.terminate(); }
}

const _globals = globalThis as unknown as { MessageChannel: new () => { port1: MessagePort; port2: MessagePort }; MessagePort: unknown };
/// A value and what goes with it, as if they had been sent.
const _handedOver = (value: unknown, transfer: unknown[] = []): { data: unknown; ports: MessagePort[] } => {
  const { port1, port2 } = new _globals.MessageChannel();
  port1.postMessage([value], transfer as never);
  const [next] = loader.ports.stateOf(port2).waiting;
  return { data: (next.data as unknown[])[0], ports: next.ports };
};

const _marked = new WeakSet<object>();
const _mark = (value: unknown): void => { if (value !== null && (typeof value === "object" || typeof value === "function")) _marked.add(value); };
export const markAsUntransferable = _mark;
export const markAsUncloneable = (value: unknown): void => { void value; };
export const isMarkedAsUntransferable = (value: unknown): boolean => value !== null && typeof value === "object" && _marked.has(value);
export const moveMessagePortToContext = (): never => _refuse("moveMessagePortToContext");
export const postMessageToThread = (): never => _refuse("postMessageToThread");
export const receiveMessageOnPort = (port: unknown): { message: unknown } | undefined => {
  if (!(port instanceof (MessagePort as unknown as new () => object))) throw Object.assign(new TypeError("The \"port\" argument must be a MessagePort instance"), { code: "ERR_INVALID_ARG_TYPE" });
  return takeMessage(port as MessagePort);
};
export const getEnvironmentData = (key: unknown): unknown => here.shared.get(key);
export const setEnvironmentData = (key: unknown, value?: unknown): void => { if (value === undefined) here.shared.delete(key); else here.shared.set(key, value); };

const { MessageChannel, MessagePort } = _globals;
export { BroadcastChannel, MessageChannel, MessagePort };
export default {
  isMainThread, isInternalThread, parentPort, workerData, threadId, threadName, resourceLimits, SHARE_ENV, Worker, markAsUntransferable,
  markAsUncloneable, isMarkedAsUntransferable, moveMessagePortToContext, receiveMessageOnPort, postMessageToThread, getEnvironmentData,
  setEnvironmentData, MessageChannel, MessagePort, BroadcastChannel,
};
