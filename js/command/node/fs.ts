// `node:fs` is a part of the library that is written in Blood (pkg/bless/src/lib/fs*.blood), over the operations of pkg/command/files.blood.
import { Buffer } from "node:buffer";
import { EventEmitter } from "node:events";
import { loader } from "node:internal/command";
import { createInterface } from "node:readline";
import { Readable, type Writable } from "node:stream";
import { clearInterval, setImmediate, setInterval } from "node:timers";

type Path = string | Uint8Array | URL;
type Any = (...args: never[]) => unknown;
type FileHandle = InstanceType<typeof EventEmitter> & { fd: number; close: () => Promise<void>; createReadStream: (options?: object) => unknown };
export interface Stats { isFile: () => boolean; isDirectory: () => boolean; mode: number; size: number; mtimeMs: number }
interface StreamOptions { flags?: unknown; mode?: unknown; fd?: number | { fd: number }; start?: number; end?: number; encoding?: string; autoClose?: boolean; emitClose?: boolean; highWaterMark?: number; signal?: unknown }
export interface ReadStream extends Readable { fd: number | null; path: Path; bytesRead: number; close: (done?: (e?: unknown) => void) => void }
export interface WriteStream extends Writable { fd: number | null; path: Path; bytesWritten: number; close: (done?: (e?: unknown) => void) => void }
interface Fs extends Record<string, Any> {
  readFileSync: (path: Path | number, options?: unknown) => string & Buffer;
  statSync: (path: Path, options?: unknown) => Stats;
  lstatSync: (path: Path, options?: unknown) => Stats;
  readdirSync: (path: Path) => string[];
  cpSync: (from: Path, to: Path, options?: object) => void;
  existsSync: (path: Path) => boolean;
  openSync: (path: Path, flags?: unknown, mode?: unknown) => number;
  readSync: (fd: number, into: ArrayBufferView, offset?: number, length?: number, position?: number) => number;
  writeSync: (fd: number, from: ArrayBufferView, offset?: number, length?: number, position?: number) => number;
  chmodSync: (path: Path, mode: number) => void;
  unlinkSync: (path: Path) => void;
  closeSync: (fd: number) => void;
  writeFileSync: (to: Path | number, data: string | ArrayBufferView, encoding?: string) => void;
}
interface Streams {
  ReadStream: new (path: Path, options?: string | StreamOptions) => ReadStream;
  WriteStream: new (path: Path, options?: string | StreamOptions) => WriteStream;
  createReadStream: (path: Path, options?: string | StreamOptions) => ReadStream;
  createWriteStream: (path: Path, options?: string | StreamOptions) => WriteStream;
}
declare const process: { cwd: () => string; arch: string };

type Pieces = AsyncIterable<string | ArrayBufferView>;
type PourOptions = { encoding?: string; mode?: unknown; flag?: unknown; signal?: AbortSignal };
/** Writes pieces into a file, or into the open one with that number, as they come. */
const pour = async (to: Path | number, pieces: Pieces, given: string | PourOptions | undefined, flag: string): Promise<void> => {
  const options: PourOptions = typeof given === "string" ? { encoding: given } : (given ?? {});
  const fd = typeof to === "number" ? to : _fs.openSync(to, options.flag ?? flag, options.mode);
  try {
    for await (const piece of pieces) {
      options.signal?.throwIfAborted();
      _fs.writeFileSync(fd, piece, options.encoding);
    }
  } finally {
    if (typeof to !== "number") _fs.closeSync(fd);
  }
};

type CopyOptions = { recursive?: boolean; dereference?: boolean; filter: (from: string, to: string) => unknown };
/** `cp` with a filter that may take its time: it is asked about everything first, and what it let through is copied then. */
const copyAsked = async (from: string, to: string, options: CopyOptions): Promise<void> => {
  const passed = new Set<string>();
  const ask = async (one: string, there: string): Promise<void> => {
    if (!(await options.filter(one, there))) return;
    passed.add(one);
    const stat = (options.dereference ? _fs.statSync : _fs.lstatSync)(one, { throwIfNoEntry: false }) as Stats | undefined;
    if (!options.recursive || !stat?.isDirectory()) return;
    for (const name of _fs.readdirSync(one)) await ask(below(one, name), below(there, name));
  };
  const below = (path: string, name: string) => (path.endsWith("/") ? path + name : `${path}/${name}`);
  await ask(from, to);
  _fs.cpSync(from, to, { ...options, filter: (one: string) => passed.has(one) });
};

const _fs = __ps_lib("node/fs", undefined, {
  file: __bless_file, process: __bless_process, watch: loader.events.watch, unwatch: loader.events.unwatch,
  setInterval, clearInterval, later: setImmediate, cwd: () => process.cwd(), bufferPrototype: Buffer.prototype, EventEmitter,
  constants: process.arch === "arm64" ? { O_DIRECTORY: 0o40000, O_NOFOLLOW: 0o100000, O_DIRECT: 0o200000 } : {},
  pour, copyAsked,
  lines: (file: FileHandle, options?: object) => createInterface({ input: file.createReadStream({ encoding: "utf8", ...options }), crlfDelay: Infinity }),
  webStream: (file: FileHandle, options?: object) => (Readable as unknown as { toWeb: Any }).toWeb(file.createReadStream(options) as never),
}) as unknown as Fs & Streams & { promises: Record<string, Any>; constants: Record<string, number>; Stats: Any; Dirent: Any; Dir: Any };

export const {
  constants, promises, Stats, Dirent, Dir, exists, existsSync, watch, watchFile, unwatchFile, access, accessSync, appendFile, appendFileSync, chmod,
  chmodSync, chown, chownSync, close, closeSync, copyFile, copyFileSync, cp, cpSync, fchmod, fchmodSync, fchown, fchownSync, fdatasync, fdatasyncSync,
  fstat, fstatSync, fsync, fsyncSync, ftruncate, ftruncateSync, futimes, futimesSync, glob, globSync, lchmod, lchmodSync, lchown, lchownSync, link, linkSync, lstat,
  lstatSync, lutimes, lutimesSync, mkdir, mkdirSync, mkdtemp, mkdtempDisposableSync, mkdtempSync, open, openAsBlob, openSync, opendir, opendirSync, read, readSync, readdir, readdirSync,
  readFile, readFileSync, readlink, readlinkSync, readv, readvSync, realpath, realpathSync, rename, renameSync, rm, rmSync, rmdir, rmdirSync, stat,
  statSync, statfs, statfsSync, symlink, symlinkSync, truncate, truncateSync, unlink, unlinkSync, utimes, utimesSync, write, writeSync, writeFile,
  writeFileSync, writev, writevSync, ReadStream, WriteStream, createReadStream, createWriteStream,
} = _fs;
export { ReadStream as FileReadStream, WriteStream as FileWriteStream };
export const { F_OK, R_OK, W_OK, X_OK } = constants;

export default _fs;
