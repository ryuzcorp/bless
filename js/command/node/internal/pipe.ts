// Pipes to other processes, and those processes: what Node's own files stand on, over pkg/command/processes.blood.
import { Duplex } from "node:stream";
import { loader } from "node:internal/command";
import { errorsByName, signals } from "node:internal/system";

const { events } = loader;
const _ask = (bytes: Uint8Array | null, operation: string, ...args: unknown[]): unknown => __bless_process(bytes, operation, ...args);
const _codeOf = (answer: unknown): string | undefined => (typeof answer === "object" && answer !== null && !(answer instanceof Uint8Array) ? (answer as HostRefusal).code : undefined);
const _failure = (code: string, syscall: string): Error => Object.assign(new Error(`${syscall} ${code}`), { errno: errorsByName()[code]?.[0] ?? -1, code, syscall });

/// One end of a pipe. It is open from the moment that a process has the other.
export class Pipe {
  fd = -1;
  onreadable: (() => void) | null = null;
  onwritable: (() => void) | null = null;
  #isAwaited = true;
  #isWatched = "";
  constructor(fd = -1) { this.fd = fd; }
  /// Says again what this waits for, after something about that has changed.
  update(): void {
    if (this.fd < 0) return;
    const wanted = `${this.onreadable !== null} ${this.onwritable !== null} ${this.#isAwaited}`;
    if (wanted === this.#isWatched) return;
    this.#isWatched = wanted;
    events.watch(this.fd, this.onreadable !== null, this.onwritable !== null, this.#isAwaited, (readable, writable) => {
      if (readable) this.onreadable?.();
      if (writable) this.onwritable?.();
    });
  }
  readStop(): void { this.onreadable = null; this.update(); }
  /// Nothing if there is nothing now, and an empty array at the end.
  read(): Uint8Array | null {
    const bytes = _ask(null, "read", this.fd, 65536), code = _codeOf(bytes);
    if (code === "EAGAIN") return null;
    if (code !== undefined && code !== "ECONNRESET") throw _failure(code, "read");
    return code === undefined ? bytes as Uint8Array : new Uint8Array(0);
  }
  /// How much of it went out.
  write(bytes: Uint8Array): number {
    const written = _ask(bytes, "write", this.fd), code = _codeOf(written);
    if (code === "EAGAIN") return 0;
    if (code !== undefined) throw _failure(code, "write");
    return written as number;
  }
  unblock(): void { _ask(null, "blocking", this.fd, false); }
  shutdown(): void { if (this.fd >= 0) _ask(null, "shutdown", this.fd); }
  close(): void {
    if (this.fd < 0) return;
    events.unwatch(this.fd);
    _ask(null, "close", this.fd);
    this.fd = -1;
  }
  ref(): void { this.#isAwaited = true; this.update(); }
  unref(): void { this.#isAwaited = false; this.update(); }
}

/// A pipe as a stream.
export class PipeStream extends Duplex {
  declare _handle: Pipe | null;
  #left: Uint8Array | null = null;
  #done: ((error?: Error | null) => void) | null = null;
  constructor(pipe: Pipe | null, { readable = true, writable = true, start = readable }: { readable?: boolean; writable?: boolean; start?: boolean } = {}) {
    super({ readable, writable, allowHalfOpen: true, emitClose: true, decodeStrings: true } as never);
    this._handle = pipe;
    if (!pipe) { this.destroy(); return; }
    // It is read from the start, up to what a stream holds back.
    if (start) this.read(0);
  }
  get pending(): boolean { return false; }
  _read(): void {
    const pipe = this._handle;
    if (!pipe || pipe.onreadable) return;
    pipe.onreadable = () => {
      let bytes: Uint8Array | null;
      try { bytes = pipe.read(); } catch (e) { this.destroy(e as Error); return; }
      if (bytes === null) return;
      const isMore = this.push(bytes.length === 0 ? null : Buffer.from(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength));
      if (!isMore) pipe.onreadable = null;
      pipe.update();
    };
    pipe.update();
  }
  _write(chunk: Uint8Array, _encoding: string, done: (error?: Error | null) => void): void {
    if (!this._handle) { done(_failure("EPIPE", "write")); return; }
    this.#left = chunk;
    this.#done = done;
    this.#flush();
  }
  #flush(): void {
    const pipe = this._handle, done = this.#done;
    if (!pipe || !this.#left || !done) return;
    try {
      this.#left = this.#left.subarray(pipe.write(this.#left));
    } catch (e) {
      this.#left = this.#done = pipe.onwritable = null;
      pipe.update();
      done(e as Error);
      return;
    }
    const isDone = this.#left.length === 0;
    if (isDone) this.#left = this.#done = null;
    pipe.onwritable = isDone ? null : () => { this.#flush(); };
    pipe.update();
    if (isDone) done();
  }
  _final(done: (error?: Error | null) => void): void {
    if (this.readable) this._handle?.shutdown();
    done();
    if (!this.readable) this.destroy();
  }
  _destroy(error: Error | null, done: (error?: Error | null) => void): void {
    this._handle?.close();
    this._handle = null;
    done(error);
  }
  destroySoon(): void { if (this.writable) this.end(() => { this.destroy(); }); else this.destroy(); }
  ref(): this { this._handle?.ref(); return this; }
  unref(): this { this._handle?.unref(); return this; }
  setTimeout(): this { return this; }
}
declare const process: { geteuid: () => number; getegid: () => number };
declare const Buffer: { from: (buffer: ArrayBuffer, at?: number, length?: number) => Uint8Array };

export interface SpawnOptions { file: string; args: string[]; envPairs?: string[]; cwd?: string; detached?: boolean; uid?: number | null; gid?: number | null; stdio: Stdio[] }
export interface Stdio { type: string; fd?: number; handle?: Pipe | { fd: number }; ipc?: boolean }

const _toSpawn = (options: SpawnOptions): object => ({
  file: options.file, args: options.args.map(String), env: options.envPairs ?? [], cwd: options.cwd ?? loader.cwd(), detached: options.detached === true,
  stdio: options.stdio.map(({ type, fd, handle, ipc }) => type === "ignore" ? type : type === "fd" || type === "inherit" ? fd : type === "wrap" ? handle!.fd : ipc ? "duplex" : "pipe"),
});
const _start = (options: SpawnOptions): [pid: number, ours: number[]] | string => {
  // A child has the user and the group of its parent, which only root could change.
  const { uid, gid } = options, own = process.geteuid();
  if ((uid ?? own) !== own || (gid ?? process.getegid()) !== process.getegid()) return own === 0 ? "ENOTSUP" : "EPERM";
  const answer = _ask(null, "spawn", _toSpawn(options));
  return _codeOf(answer) ?? answer as [number, number[]];
};
const _nameOf = (number: number): string => Object.keys(signals).find((name) => signals[name] === number) ?? `SIG${number}`;

/// A child. Its functions answer with 0 or a number of an error, as libuv's do.
export class Process {
  pid: number | undefined = undefined;
  onexit: ((code: number, signal: string | undefined) => void) | null = null;
  spawn(options: SpawnOptions): number {
    const made = _start(options);
    if (typeof made === "string") return errorsByName()[made]?.[0] ?? -1;
    const [pid, ours] = made;
    this.pid = pid;
    options.stdio.forEach(({ type, handle }, i) => { if (type !== "wrap" && handle instanceof Pipe) handle.fd = ours[i]; });
    events.child(pid, (code, signal) => { this.onexit?.(code, signal === 0 ? undefined : _nameOf(signal)); });
    return 0;
  }
  kill(signal: number): number { return this.pid !== undefined && __bless_system("kill", this.pid, signal) === true ? 0 : errorsByName().ESRCH[0]; }
  ref(): void { if (this.pid) _ask(null, "awaitChild", this.pid, true); }
  unref(): void { if (this.pid) _ask(null, "awaitChild", this.pid, false); }
  close(): void { this.onexit = null; }
}

interface SyncOptions extends SpawnOptions { timeout?: number; maxBuffer?: number; killSignal?: number; stdio: (Stdio & { input?: Uint8Array })[] }
interface SyncResult { pid: number; status: number | null; signal: string | null; output: (Uint8Array | null)[] | null; error?: number }

/// Runs a child to its end while nothing else happens.
export const spawnSync = (options: SyncOptions): SyncResult => {
  const made = _start(options);
  if (typeof made === "string") return { pid: 0, status: null, signal: null, output: null, error: errorsByName()[made]?.[0] ?? -1 };
  const [pid, ours] = made;
  const most = options.maxBuffer ?? Infinity, until = options.timeout ? performance.now() + options.timeout : Infinity;
  const pipes = ours.map((fd) => new Pipe(fd)), left = options.stdio.map(({ input }) => input && new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
  const parts: Uint8Array[][] = ours.map(() => []), sizes = ours.map(() => 0);
  let error: number | undefined, isKilled = false, end: [number, number] | null = null;
  const kill = (why: string): void => {
    error ??= errorsByName()[why][0];
    if (!isKilled) __bless_system("kill", pid, options.killSignal || signals.SIGTERM);
    isKilled = true;
  };
  pipes.forEach((pipe, i) => { if (i === 0 && !left[0]?.length) pipe.close(); });
  while (true) {
    const open = pipes.map((pipe, i) => [pipe.fd, i === 0] as const).filter(([fd]) => fd >= 0);
    const wait = until === Infinity ? undefined : Math.max(0, Math.ceil(until - performance.now()));
    if (wait === 0 && end === null) kill("ETIMEDOUT");
    const ready = new Set(_ask(null, "waitFor", open, end ? 0 : pid, end ? 0 : isKilled ? undefined : wait) as number[]);
    pipes.forEach((pipe, i) => {
      if (!ready.has(pipe.fd)) return;
      if (i === 0) {
        try { left[0] = left[0]!.subarray(pipe.write(left[0]!)); } catch { left[0] = undefined; }
        if (!left[0]?.length) pipe.close();
        return;
      }
      const bytes = pipe.read();
      if (bytes === null) return;
      if (bytes.length === 0) { pipe.close(); return; }
      parts[i].push(bytes);
      sizes[i] += bytes.length;
      if (sizes[i] > most) { kill("ENOBUFS"); pipe.close(); }
    });
    // A child may be gone while others hold its pipes open. And what it wrote last may have come since we looked, so there
    // is one more look after its end.
    const isQuiet = pipes.every((pipe, i) => i === 0 || !ready.has(pipe.fd));
    if (isQuiet && end) break;
    if (isQuiet) end = _ask(null, "end", pid) as [number, number] | null;
  }
  for (const pipe of pipes) pipe.close();
  const joined = (list: Uint8Array[], size: number): Uint8Array => {
    const out = Buffer.from(new ArrayBuffer(size));
    let at = 0;
    for (const part of list) { out.set(part, at); at += part.length; }
    return out;
  };
  return {
    pid, status: end[1] === 0 ? end[0] : null, signal: end[1] === 0 ? null : _nameOf(end[1]),
    output: ours.map((_, i) => (options.stdio[i].type === "pipe" && i > 0 ? joined(parts[i], sizes[i]) : null)), ...(error === undefined ? {} : { error }),
  };
};
