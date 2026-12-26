// `node:fs` is a part of the library that is written in Blood, over the operations of pkg/command/files.blood. Its streams are still here.
import { Buffer } from "node:buffer";
import { EventEmitter } from "node:events";
import { loader } from "node:internal/command";
import { invalidArgType, invalidArgValue, outOfRange, validateInteger } from "node:internal/errors";
import { createInterface } from "node:readline";
import { Readable, Writable } from "node:stream";
import { clearInterval, setImmediate, setInterval } from "node:timers";

type Path = string | Uint8Array | URL;
type Any = (...args: never[]) => unknown;
type FileHandle = InstanceType<typeof EventEmitter> & { fd: number; close: () => Promise<void>; createReadStream: (options?: object) => unknown };
export interface Stats { isFile: () => boolean; isDirectory: () => boolean; mode: number; size: number; mtimeMs: number }
interface Fs extends Record<string, Any> {
  readFileSync: (path: Path | number, options?: unknown) => string & Buffer;
  statSync: (path: Path, options?: unknown) => Stats;
  existsSync: (path: Path) => boolean;
  openSync: (path: Path, flags?: unknown, mode?: unknown) => number;
  readSync: (fd: number, into: ArrayBufferView, offset?: number, length?: number, position?: number) => number;
  writeSync: (fd: number, from: ArrayBufferView, offset?: number, length?: number, position?: number) => number;
  chmodSync: (path: Path, mode: number) => void;
  unlinkSync: (path: Path) => void;
  closeSync: (fd: number) => void;
}
declare const process: { cwd: () => string; arch: string };

const _fs = __ps_lib("node/fs", undefined, {
  file: __bless_file, process: __bless_process, watch: loader.events.watch, unwatch: loader.events.unwatch,
  setInterval, clearInterval, later: setImmediate, cwd: () => process.cwd(), bufferPrototype: Buffer.prototype, EventEmitter,
  constants: process.arch === "arm64" ? { O_DIRECTORY: 0o40000, O_NOFOLLOW: 0o100000, O_DIRECT: 0o200000 } : {},
  lines: (file: FileHandle, options?: object) => createInterface({ input: file.createReadStream({ encoding: "utf8", ...options }), crlfDelay: Infinity }),
  webStream: (file: FileHandle, options?: object) => (Readable as unknown as { toWeb: Any }).toWeb(file.createReadStream(options) as never),
}) as unknown as Fs & { promises: Record<string, Any>; constants: Record<string, number>; Stats: Any; Dirent: Any; Dir: Any };

const _toPath = __ps_lib("node/fs/path") as unknown as (path: Path) => string;
export const {
  constants, promises, Stats, Dirent, Dir, exists, existsSync, watch, watchFile, unwatchFile, access, accessSync, appendFile, appendFileSync, chmod,
  chmodSync, chown, chownSync, close, closeSync, copyFile, copyFileSync, cp, cpSync, fchmod, fchmodSync, fchown, fchownSync, fdatasync, fdatasyncSync,
  fstat, fstatSync, fsync, fsyncSync, ftruncate, ftruncateSync, futimes, futimesSync, lchmod, lchmodSync, lchown, lchownSync, link, linkSync, lstat,
  lstatSync, lutimes, lutimesSync, mkdir, mkdirSync, mkdtemp, mkdtempSync, open, openSync, opendir, opendirSync, read, readSync, readdir, readdirSync,
  readFile, readFileSync, readlink, readlinkSync, readv, readvSync, realpath, realpathSync, rename, renameSync, rm, rmSync, rmdir, rmdirSync, stat,
  statSync, statfs, statfsSync, symlink, symlinkSync, truncate, truncateSync, unlink, unlinkSync, utimes, utimesSync, write, writeSync, writeFile,
  writeFileSync, writev, writevSync,
} = _fs;
export const { F_OK, R_OK, W_OK, X_OK } = constants;

// ---------------------------------------------------------------------------
// Streams
// ---------------------------------------------------------------------------

interface StreamOptions { flags?: unknown; mode?: unknown; fd?: number | { fd: number }; start?: number; end?: number; encoding?: string; autoClose?: boolean; emitClose?: boolean; highWaterMark?: number; signal?: unknown }
/// Closing an open file of `fs.promises` is its own business.
const _streamFd = ({ fd }: StreamOptions): number | null => typeof fd === "object" ? fd.fd : fd ?? null;
// Functions and not classes: old packages call them without `new`, and extend them with `ReadStream.call(this)`.
export interface ReadStream extends Readable { fd: number | null; path: Path; bytesRead: number; flags: unknown; close: (done?: (e?: unknown) => void) => void; open?: () => void }
export const ReadStream = function (this: ReadStream, path: Path, options?: string | StreamOptions): unknown {
  if (!(this instanceof ReadStream)) return new ReadStream(path, options);
  const given = _streamOptions(options);
  let at = given.start;
  if (typeof given.fd === "object") Object.defineProperty(this, "_handle", { value: given.fd });
  Object.assign(this, { fd: _streamFd(given), path: given.fd === undefined ? _toPath(path) : path, flags: given.flags ?? "r", mode: given.mode ?? 0o666, start: given.start, end: given.end ?? Infinity, bytesRead: 0 });
  (Readable as unknown as Any).call(this, {
    highWaterMark: given.highWaterMark ?? 65536, encoding: given.encoding, autoDestroy: given.autoClose ?? true, emitClose: given.emitClose ?? true, signal: given.signal,
    construct(this: ReadStream, done: (e?: unknown) => void) { _openStream(this, path, given.mode, done); },
    read(this: ReadStream, size: number) {
      try {
        const most = given.end === undefined ? size : Math.min(size, given.end + 1 - (at ?? this.bytesRead));
        if (most <= 0) { this.push(null); return; }
        const buffer = Buffer.allocUnsafe(most), n = readSync(this.fd!, buffer, 0, most, at);
        if (at !== undefined) at += n;
        this.bytesRead += n;
        this.push(n === 0 ? null : buffer.subarray(0, n));
      } catch (e) { this.destroy(e as Error); }
    },
    destroy(this: ReadStream, error: unknown, done: (e?: unknown) => void) { _closeStream(this, error, done); },
  } as never);
} as unknown as { new (path: Path, options?: string | StreamOptions): ReadStream; prototype: ReadStream };
Object.setPrototypeOf(ReadStream, Readable);
ReadStream.prototype = Object.create(Readable.prototype, { constructor: { value: ReadStream, writable: true, configurable: true } }) as ReadStream;
Object.defineProperty(ReadStream, "name", { value: "ReadStream" });
ReadStream.prototype.close = function (this: ReadStream, done) { if (done) this.once("close", done as never); this.destroy(); };

export interface WriteStream extends Writable { fd: number | null; path: Path; bytesWritten: number; flags: unknown; close: (done?: (e?: unknown) => void) => void; open?: () => void }
export const WriteStream = function (this: WriteStream, path: Path, options?: string | StreamOptions): unknown {
  if (!(this instanceof WriteStream)) return new WriteStream(path, options);
  const given = _streamOptions(options);
  let at = given.start;
  if (typeof given.fd === "object") Object.defineProperty(this, "_handle", { value: given.fd });
  Object.assign(this, { fd: _streamFd(given), path: given.fd === undefined ? _toPath(path) : path, flags: given.flags ?? (given.start === undefined ? "w" : "r+"), mode: given.mode ?? 0o666, start: given.start, bytesWritten: 0 });
  (Writable as unknown as Any).call(this, {
    highWaterMark: given.highWaterMark ?? 16384, defaultEncoding: given.encoding, autoDestroy: given.autoClose ?? true, emitClose: given.emitClose ?? true, signal: given.signal,
    construct(this: WriteStream, done: (e?: unknown) => void) { _openStream(this, path, given.mode, done); },
    write(this: WriteStream, chunk: Uint8Array, _encoding: string, done: (e?: unknown) => void) {
      try {
        writeSync(this.fd!, chunk, 0, chunk.length, at);
        if (at !== undefined) at += chunk.length;
        this.bytesWritten += chunk.length;
        done();
      } catch (e) { done(e); }
    },
    destroy(this: WriteStream, error: unknown, done: (e?: unknown) => void) { _closeStream(this, error, done); },
  } as never);
} as unknown as { new (path: Path, options?: string | StreamOptions): WriteStream; prototype: WriteStream };
Object.setPrototypeOf(WriteStream, Writable);
WriteStream.prototype = Object.create(Writable.prototype, { constructor: { value: WriteStream, writable: true, configurable: true } }) as WriteStream;
Object.defineProperty(WriteStream, "name", { value: "WriteStream" });
WriteStream.prototype.close = function (this: WriteStream, done) { if (done) this.once("close", done as never); this.end(); };

const _streamOptions = (options: unknown): StreamOptions => {
  if (options !== undefined && options !== null && typeof options !== "string" && typeof options !== "object") throw invalidArgType("options", "one of type string or object", options);
  const given: StreamOptions = typeof options === "string" ? { encoding: options } : options ?? {};
  if (given.encoding && !Buffer.isEncoding(given.encoding)) throw invalidArgValue("encoding", given.encoding, "is invalid encoding");
  for (const name of ["start", "end"] as const) if (given[name] !== undefined && !(name === "end" && given.end === Infinity)) validateInteger(given[name], name, 0);
  if ((given.end ?? Infinity) < (given.start ?? 0)) throw outOfRange("start", `<= "end" (here: ${given.end})`, given.start);
  return given.end === Infinity ? { ...given, end: undefined } : given;
};
const _openStream = (stream: ReadStream | WriteStream, path: Path, mode: unknown, done: (e?: unknown) => void): void => {
  // A package that wraps `fs` may bring its own way to open the file.
  if (typeof stream.open === "function") {
    stream.once("open", () => { done(); });
    stream.once("error", done);
    stream.open();
    return;
  }
  try {
    const isGiven = stream.fd !== null;
    stream.fd ??= openSync(path, stream.flags, mode);
    done();
    if (!isGiven) stream.emit("open", stream.fd);
    stream.emit("ready");
  } catch (e) { done(e); }
};
const _closeStream = (stream: { fd: number | null; _handle?: FileHandle }, error: unknown, done: (e?: unknown) => void): void => {
  const { fd } = stream;
  stream.fd = null;
  if (stream._handle) { stream._handle.close().then(() => { done(error); }, done); return; }
  try { if (fd !== null) closeSync(fd); } catch (e) { error ??= e; }
  done(error);
};
export const createReadStream = (path: Path, options?: string | StreamOptions): ReadStream => new ReadStream(path, options);
export const createWriteStream = (path: Path, options?: string | StreamOptions): WriteStream => new WriteStream(path, options);

Object.assign(_fs, {
  F_OK, R_OK, W_OK, X_OK, ReadStream, WriteStream, FileReadStream: ReadStream, FileWriteStream: WriteStream, createReadStream, createWriteStream,
});
export default _fs;
