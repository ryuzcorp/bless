// `node:fs` over the operations of pkg/command/files.blood. Those are done when they return: the variants with a callback
// or a promise only bring the news later, so that a program sees the order that it expects.
import { Buffer } from "node:buffer";
import { EventEmitter } from "node:events";
import { invalidArgType, outOfRange, validateFunction, validateInteger } from "node:internal/errors";
import { Readable, Writable } from "node:stream";
import { fileURLToPath } from "node:url";

type Path = string | Uint8Array | URL;
type Encoding = string | null | undefined;
type Fields = [kind: string, size: number, modified: string, changed: string, ino: number, mode: number, dev: number, nlink: number];

declare const process: { cwd: () => string; umask: () => number };
declare const setImmediate: (run: () => void) => unknown;

export const constants = Object.freeze({
  UV_FS_SYMLINK_DIR: 1, UV_FS_SYMLINK_JUNCTION: 2, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, UV_DIRENT_UNKNOWN: 0, UV_DIRENT_FILE: 1, UV_DIRENT_DIR: 2,
  UV_DIRENT_LINK: 3, S_IFMT: 0o170000, S_IFREG: 0o100000, S_IFDIR: 0o040000, S_IFCHR: 0o020000, S_IFBLK: 0o060000, S_IFIFO: 0o010000,
  S_IFLNK: 0o120000, S_IFSOCK: 0o140000, O_CREAT: 0o100, O_EXCL: 0o200, O_NOCTTY: 0o400, O_TRUNC: 0o1000, O_APPEND: 0o2000, O_DIRECTORY: 0o200000,
  O_NOFOLLOW: 0o400000, O_SYNC: 0o4010000, O_NONBLOCK: 0o4000, S_IRWXU: 0o700, S_IRUSR: 0o400, S_IWUSR: 0o200, S_IXUSR: 0o100, S_IRWXG: 0o070,
  S_IRGRP: 0o040, S_IWGRP: 0o020, S_IXGRP: 0o010, S_IRWXO: 0o007, S_IROTH: 0o004, S_IWOTH: 0o002, S_IXOTH: 0o001, F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1,
  UV_FS_COPYFILE_EXCL: 1, COPYFILE_EXCL: 1, UV_FS_COPYFILE_FICLONE: 2, COPYFILE_FICLONE: 2, UV_FS_COPYFILE_FICLONE_FORCE: 4, COPYFILE_FICLONE_FORCE: 4,
});
export const { F_OK, R_OK, W_OK, X_OK } = constants;

// ---------------------------------------------------------------------------
// Arguments and errors
// ---------------------------------------------------------------------------

const _MEANING: Record<string, [text: string, errno: number]> = {
  EPERM: ["operation not permitted", 1], ENOENT: ["no such file or directory", 2], EIO: ["i/o error", 5], EBADF: ["bad file descriptor", 9], EAGAIN: ["resource temporarily unavailable", 11],
  EACCES: ["permission denied", 13], EBUSY: ["resource busy or locked", 16], EEXIST: ["file already exists", 17], EXDEV: ["cross-device link not permitted", 18], ENOTDIR: ["not a directory", 20],
  EISDIR: ["illegal operation on a directory", 21], EINVAL: ["invalid argument", 22], EMFILE: ["too many open files", 24], ENOSPC: ["no space left on device", 28],
  EROFS: ["read-only file system", 30], EPIPE: ["broken pipe", 32], ENAMETOOLONG: ["name too long", 36], ENOSYS: ["function not implemented", 38], ENOTEMPTY: ["directory not empty", 39], ELOOP: ["too many symbolic links encountered", 40],
};
const _fail = (code: string, syscall: string, path?: string, dest?: string): never => {
  const [text, errno] = _MEANING[code] ?? ["unknown error", 0];
  const shown = path === undefined ? "" : ` '${path}'${dest === undefined ? "" : ` -> '${dest}'`}`;
  throw Object.assign(new Error(`${code}: ${text}, ${syscall}${shown}`), { errno: -errno, code, syscall, ...(path === undefined ? {} : { path }), ...(dest === undefined ? {} : { dest }) });
};
const _path = (given: unknown, name = "path"): string => {
  let path: unknown = given;
  if (given instanceof URL) path = fileURLToPath(given);
  else if (given instanceof Uint8Array) path = Buffer.from(given).toString();
  if (typeof path !== "string") throw invalidArgType(name, "of type string or an instance of Buffer or URL", given);
  if (path.includes("\0")) throw Object.assign(new TypeError(`The argument '${name}' must be a string, Uint8Array, or URL without null bytes. Received ${JSON.stringify(path)}`), { code: "ERR_INVALID_ARG_VALUE" });
  return path;
};
/// A program may have moved to another directory, of which the process itself knows nothing.
const _full = (path: string): string => path.startsWith("/") ? path : `${process.cwd()}/${path}`;
const _fd = (given: unknown): number => {
  if (typeof given !== "number") throw invalidArgType("fd", "of type number", given);
  if (!Number.isInteger(given) || given < 0 || given > 2147483647) throw outOfRange("fd", ">= 0 && <= 2147483647", given);
  return given;
};
const _ask = (operation: string, syscall: string, shown: [string?, string?], ...args: unknown[]): unknown => {
  const answer = __bless_file(null, operation, ...args);
  return typeof answer === "object" && answer !== null && "code" in answer ? _fail((answer as HostRefusal).code, syscall, ...shown) : answer;
};
const _onPath = (operation: string, syscall: string, given: unknown, ...args: unknown[]): unknown => {
  const path = _path(given);
  return _ask(operation, syscall, [path], _full(path), ...args);
};
const _encodingOf = (options: unknown): Encoding => typeof options === "string" ? options : (options as { encoding?: Encoding } | null | undefined)?.encoding;
const _checked = (encoding: Encoding): Encoding => {
  if (encoding && encoding !== "buffer" && !Buffer.isEncoding(encoding)) throw Object.assign(new TypeError(`The argument 'encoding' is invalid encoding. Received '${encoding}'`), { code: "ERR_INVALID_ARG_VALUE" });
  return encoding;
};
const _decoded = (bytes: Uint8Array, encoding: Encoding): string | Buffer => {
  const buffer = Buffer.from(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength);
  return encoding && encoding !== "buffer" ? buffer.toString(encoding as never) : buffer;
};
const _bytes = (data: unknown, encoding: Encoding): Uint8Array => {
  if (typeof data === "string") return Buffer.from(data, (encoding ?? "utf8") as never);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer as ArrayBuffer, data.byteOffset, data.byteLength);
  throw invalidArgType("data", "of type string or an instance of Buffer, TypedArray, or DataView", data);
};
const _mode = (given: unknown, fallback: number): number => {
  const mode = typeof given === "string" ? Number.parseInt(given, 8) : given ?? fallback;
  if (typeof mode !== "number") throw invalidArgType("mode", "of type number", given);
  return mode & 0o7777;
};
/// What `flags` asks for, in the words of fopen. The numbers are those of Linux.
const _flags = (flags: unknown = "r"): string => {
  if (typeof flags === "string") {
    const text = flags.replace("s", "").replace(/^(.)\+x$|^x(.)$/, "$1$2x");
    const known = text === "xw+" || text === "w+x" ? "wx+" : text === "ax" ? "a" : text;
    if (["r", "r+", "w", "w+", "a", "a+", "wx", "wx+", "ax+"].includes(known)) return known.replace("a+", "a").replace("ax+", "a");
  } else if (typeof flags === "number") {
    const isWritten = (flags & 3) !== 0, isRead = (flags & 3) !== 1;
    if (!isWritten) return "r";
    if (flags & constants.O_APPEND) return "a";
    if (flags & constants.O_EXCL) return isRead ? "wx+" : "wx";
    return flags & constants.O_TRUNC || flags & constants.O_CREAT && !isRead ? isRead ? "w+" : "w" : "r+";
  }
  throw Object.assign(new TypeError(`The argument 'flags' is invalid. Received ${JSON.stringify(flags)}`), { code: "ERR_INVALID_ARG_VALUE" });
};
const _seconds = (time: unknown): number | null => time instanceof Date ? time.getTime() : typeof time === "number" || typeof time === "string" && time !== "" ? Number(time) * 1000 : null;

// ---------------------------------------------------------------------------
// What the disk says about a file
// ---------------------------------------------------------------------------

const _KINDS: Record<string, string> = { isFile: "file", isDirectory: "dir", isSymbolicLink: "link" };
const _KIND_BITS: Record<string, number> = { file: constants.S_IFREG, dir: constants.S_IFDIR, link: constants.S_IFLNK, other: 0 };
export class Stats {
  declare isFile: () => boolean;
  declare isDirectory: () => boolean;
  declare isSymbolicLink: () => boolean;
  declare mode: number;
  declare size: number;
  declare mtimeMs: number;
  constructor(fields?: Fields, isBig = false) {
    if (!fields) return;
    const [kind, size, modified, changed, ino, mode, dev, nlink] = fields;
    const as = (value: number): unknown => isBig ? BigInt(value) : value;
    Object.defineProperty(this, "_kind", { value: kind });
    Object.assign(this, {
      dev: as(dev), mode: as(mode || _KIND_BITS[kind] | 0o644), nlink: as(nlink), uid: as(0), gid: as(0), rdev: as(0), blksize: as(4096), ino: as(ino), size: as(size), blocks: as(Math.ceil(size / 512)),
    });
    // The disk tells no time of the last access or of the birth to us.
    for (const [name, text] of [["atime", modified], ["mtime", modified], ["ctime", changed], ["birthtime", changed]]) {
      const ns = BigInt(text), ms = Number(ns) / 1e6;
      Object.assign(this, { [`${name}Ms`]: isBig ? ns / 1000000n : ms, ...(isBig ? { [`${name}Ns`]: ns } : {}), [name]: new Date(ms) });
    }
  }
}
for (const [name, kind] of Object.entries(_KINDS)) (Stats.prototype as unknown as Record<string, unknown>)[name] = function (this: { _kind: string }) { return this._kind === kind; };
for (const [name, bits] of [["isFIFO", constants.S_IFIFO], ["isSocket", constants.S_IFSOCK], ["isCharacterDevice", constants.S_IFCHR], ["isBlockDevice", constants.S_IFBLK]] as const) {
  (Stats.prototype as unknown as Record<string, unknown>)[name] = function (this: Stats) { return (Number(this.mode) & constants.S_IFMT) === bits; };
}
export class Dirent {
  declare name: string;
  declare parentPath: string;
  declare path: string;
  declare isDirectory: () => boolean;
  constructor(name: string, kind: string, parentPath: string) {
    Object.assign(this, { name, parentPath, path: parentPath });
    Object.defineProperty(this, "_kind", { value: kind });
  }
}
for (const name of ["isFile", "isDirectory", "isSymbolicLink"]) (Dirent.prototype as unknown as Record<string, unknown>)[name] = (Stats.prototype as unknown as Record<string, unknown>)[name];
for (const name of ["isFIFO", "isSocket", "isCharacterDevice", "isBlockDevice"]) (Dirent.prototype as unknown as Record<string, unknown>)[name] = () => false;

interface StatOptions { bigint?: boolean; throwIfNoEntry?: boolean }
const _stat = (syscall: string, follows: boolean) => (path: Path, options?: StatOptions): Stats | undefined => {
  const name = _path(path), answer = __bless_file(null, "stat", _full(name), follows);
  if (Array.isArray(answer)) return new Stats(answer as Fields, options?.bigint);
  const { code } = answer as HostRefusal;
  return options?.throwIfNoEntry === false && (code === "ENOENT" || code === "ENOTDIR") ? undefined : _fail(code, syscall, name);
};
export const statSync = _stat("stat", true);
export const lstatSync = _stat("lstat", false);
export const fstatSync = (fd: number, options?: StatOptions): Stats => {
  if (_fd(fd) <= 2) return new Stats(["other", 0, "0", "0", 0, constants.S_IFCHR | 0o620, 0, 1], options?.bigint);
  return new Stats(_ask("statFile", "fstat", [], fd) as Fields, options?.bigint);
};
export const existsSync = (path: Path): boolean => {
  try { return Array.isArray(__bless_file(null, "stat", _full(_path(path)), true)); } catch { return false; }
};
export const accessSync = (path: Path, mode = constants.F_OK): void => {
  const name = _path(path), found = __bless_file(null, "stat", _full(name), true);
  if (!Array.isArray(found)) _fail((found as HostRefusal).code, "access", name);
  // Of the rights only that to run it can be told without trying.
  if (mode & constants.X_OK && (found as Fields)[0] === "file" && !((found as Fields)[5] & 0o111)) _fail("EACCES", "access", name);
};

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

interface WriteOptions { encoding?: Encoding; mode?: unknown; flag?: unknown }
export const openSync = (path: Path, flags?: unknown, mode?: unknown): number => {
  const name = _path(path), how = _flags(flags), full = _full(name);
  const permissions = _mode(mode, 0o666);
  if ((flags === "ax" || flags === "ax+") && existsSync(name)) _fail("EEXIST", "open", name);
  if (how !== "r") { const found = __bless_file(null, "stat", full, true); if (Array.isArray(found) && found[0] === "dir") _fail("EISDIR", "open", name); }
  return _ask("open", "open", [name], full, how, permissions) as number;
};
export const closeSync = (fd: number): void => { _ask("closeFile", "close", [], _fd(fd)); };
const _readAll = (fd: number): Uint8Array => {
  const parts: Uint8Array[] = [];
  for (;;) {
    const part = _ask("readFile", "read", [], fd, 1048576) as Uint8Array;
    if (part.length === 0) return Buffer.concat(parts);
    parts.push(part);
  }
};
export const readFileSync = (path: Path | number, options?: unknown): string | Buffer => {
  const encoding = _checked(_encodingOf(options));
  return _decoded(typeof path === "number" ? _readAll(_fd(path)) : _onPath("read", "open", path) as Uint8Array, encoding);
};
const _writeBytes = (fd: number, bytes: Uint8Array, position: number | null): void => {
  const answer = __bless_file(bytes, "writeFile", fd, null, position);
  if (answer !== null) _fail((answer as HostRefusal).code, "write");
};
export const writeFileSync = (path: Path | number, data: unknown, options?: string | WriteOptions | null): void => {
  const given: WriteOptions = typeof options === "string" ? { encoding: options } : options ?? {};
  const bytes = _bytes(data, _checked(given.encoding));
  if (typeof path === "number") return _writeBytes(_fd(path), bytes, null);
  const fd = openSync(path, given.flag ?? "w", given.mode);
  try { _writeBytes(fd, bytes, null); } finally { closeSync(fd); }
};
export const appendFileSync = (path: Path | number, data: unknown, options?: string | WriteOptions | null): void => {
  writeFileSync(path, data, { flag: "a", ...(typeof options === "string" ? { encoding: options } : options) });
};
interface ReadOptions { offset?: number; length?: number; position?: number | bigint | null; buffer?: ArrayBufferView }
export const readSync = (fd: number, buffer: ArrayBufferView, offset?: number | ReadOptions | null, length?: number, position?: number | bigint | null): number => {
  if (!ArrayBuffer.isView(buffer)) throw invalidArgType("buffer", "an instance of Buffer, TypedArray, or DataView", buffer);
  const given: ReadOptions = typeof offset === "object" && offset !== null ? offset : { offset: offset ?? 0, length, position };
  const from = given.offset ?? 0, most = given.length ?? buffer.byteLength - from;
  if (from < 0 || from > buffer.byteLength) throw outOfRange("offset", `>= 0 && <= ${buffer.byteLength}`, from);
  if (most < 0 || most > buffer.byteLength - from) throw outOfRange("length", `>= 0 && <= ${buffer.byteLength - from}`, most);
  if (most === 0) return 0;
  const at = given.position === undefined || given.position === null || given.position < 0 ? null : Number(given.position);
  const bytes = _ask("readFile", "read", [], _fd(fd), most, at) as Uint8Array;
  new Uint8Array(buffer.buffer as ArrayBuffer, buffer.byteOffset, buffer.byteLength).set(bytes, from);
  return bytes.length;
};
export const writeSync = (fd: number, data: unknown, offset?: number | ReadOptions | null, length?: number | string, position?: number | null): number => {
  if (typeof data === "string") {
    const bytes = _bytes(data, _checked(length as string | undefined));
    _writeBytes(_fd(fd), bytes, typeof offset === "number" ? offset : null);
    return bytes.length;
  }
  const bytes = _bytes(data, null);
  const given: ReadOptions = typeof offset === "object" && offset !== null ? offset : { offset: offset ?? 0, length: length as number | undefined, position };
  const from = given.offset ?? 0, part = bytes.subarray(from, from + (given.length ?? bytes.length - from));
  _writeBytes(_fd(fd), part, typeof given.position === "number" ? given.position : null);
  return part.length;
};
export const readvSync = (fd: number, buffers: ArrayBufferView[], position?: number | null): number => {
  let total = 0;
  for (const buffer of buffers) {
    const n = readSync(fd, buffer, 0, buffer.byteLength, typeof position === "number" ? position + total : null);
    total += n;
    if (n < buffer.byteLength) break;
  }
  return total;
};
export const writevSync = (fd: number, buffers: ArrayBufferView[], position?: number | null): number => {
  let total = 0;
  for (const buffer of buffers) total += writeSync(fd, buffer, 0, buffer.byteLength, typeof position === "number" ? position + total : null);
  return total;
};
export const ftruncateSync = (fd: number, length = 0): void => { _ask("truncateFile", "ftruncate", [], _fd(fd), length); };
export const truncateSync = (path: Path | number, length = 0): void => {
  if (typeof path === "number") return ftruncateSync(path, length);
  const fd = openSync(path, "r+");
  try { ftruncateSync(fd, length); } finally { closeSync(fd); }
};
export const fsyncSync = (fd: number): void => { _ask("syncFile", "fsync", [], _fd(fd)); };
export const fdatasyncSync = fsyncSync;
export const copyFileSync = (from: Path, to: Path, mode = 0): void => {
  const source = _path(from, "src"), target = _path(to, "dest");
  const found = __bless_file(null, "stat", _full(source), true);
  if (!Array.isArray(found)) _fail((found as HostRefusal).code, "copyfile", source, target);
  if ((found as Fields)[0] === "dir") _fail("EISDIR", "copyfile", source, target);
  if (mode & constants.COPYFILE_EXCL && existsSync(target)) _fail("EEXIST", "copyfile", source, target);
  const bytes = _ask("read", "copyfile", [source, target], _full(source)) as Uint8Array;
  writeFileSync(target, bytes, { mode: (found as Fields)[5] & 0o777 });
};
export const utimesSync = (path: Path, atime: unknown, mtime: unknown): void => { _onPath("times", "utime", path, _seconds(atime), _seconds(mtime)); };
export const lutimesSync = utimesSync;
export const futimesSync = (fd: number, atime: unknown, mtime: unknown): void => { _ask("timesFile", "futime", [], _fd(fd), _seconds(atime), _seconds(mtime)); };
const _changeMode = (operation: string, syscall: string) => (path: Path, mode: unknown): void => { _onPath(operation, syscall, path, _mode(mode, 0)); };
export const chmodSync = _changeMode("mode", "chmod");
export const lchmodSync = chmodSync;
export const fchmodSync = (fd: number, mode: unknown): void => { _ask("modeFile", "fchmod", [], _fd(fd), _mode(mode, 0)); };
/// Files belong to whoever runs the program; another owner is only accepted.
export const chownSync = (path: Path, _uid: number, _gid: number): void => { accessSync(path); };
export const lchownSync = chownSync;
export const fchownSync = (fd: number, _uid: number, _gid: number): void => { _fd(fd); };

// ---------------------------------------------------------------------------
// Names and directories
// ---------------------------------------------------------------------------

export const renameSync = (from: Path, to: Path): void => {
  const [a, b] = [_path(from, "oldPath"), _path(to, "newPath")];
  _ask("rename", "rename", [a, b], _full(a), _full(b));
};
export const linkSync = (from: Path, to: Path): void => {
  const [a, b] = [_path(from, "existingPath"), _path(to, "newPath")];
  _ask("link", "link", [a, b], _full(a), _full(b));
};
export const symlinkSync = (target: Path, path: Path, _type?: string | null): void => {
  const [a, b] = [_path(target, "target"), _path(path)];
  _ask("symlink", "symlink", [a, b], a, _full(b));
};
const _named = (text: string, options: unknown): string | Buffer => _encodingOf(options) === "buffer" ? Buffer.from(text) : text;
export const readlinkSync = (path: Path, options?: unknown): string | Buffer => _named(_onPath("readlink", "readlink", path) as string, options);
export const realpathSync = Object.assign((path: Path, options?: unknown): string | Buffer => _named(_onPath("realpath", "realpath", path) as string, options), {
  native: (path: Path, options?: unknown): string | Buffer => realpathSync(path, options),
});
const _kindOf = (path: string): string | undefined => { const found = __bless_file(null, "stat", _full(path), false); return Array.isArray(found) ? found[0] as string : undefined; };
export const unlinkSync = (path: Path): void => {
  const name = _path(path);
  if (_kindOf(name) === "dir") _fail("EISDIR", "unlink", name);
  _onPath("remove", "unlink", name);
};
interface RemoveOptions { recursive?: boolean; force?: boolean }
export const rmdirSync = (path: Path, options?: RemoveOptions): void => {
  const name = _path(path), kind = _kindOf(name);
  if (kind !== undefined && kind !== "dir") _fail("ENOTDIR", "rmdir", name);
  _onPath(options?.recursive ? "removeTree" : "remove", "rmdir", name);
};
export const rmSync = (path: Path, options?: RemoveOptions): void => {
  const name = _path(path), kind = _kindOf(name);
  if (kind === undefined) { if (!options?.force) _fail("ENOENT", "rm", name); return; }
  if (kind === "dir" && !options?.recursive) throw Object.assign(new Error(`Path is a directory: rm returned EISDIR (is a directory) ${name}`), { name: "SystemError", code: "ERR_FS_EISDIR", path: name, syscall: "rm", errno: 21 });
  _onPath(kind === "dir" ? "removeTree" : "remove", "rm", name);
};
export const mkdirSync = (path: Path, options?: number | string | { recursive?: boolean; mode?: unknown } | null): string | undefined => {
  const name = _path(path), given = typeof options === "object" ? options ?? {} : { mode: options };
  const mode = _mode(given.mode, 0o777);
  if (!given.recursive) { _onPath("mkdir", "mkdir", name, mode); return undefined; }
  const missing: string[] = [];
  for (let at = _full(name).replace(/(?<=.)\/+$/, ""); ; at = at.slice(0, Math.max(at.lastIndexOf("/"), 1))) {
    const found = __bless_file(null, "stat", at, true);
    if (Array.isArray(found)) { if (found[0] !== "dir") _fail(missing.length === 0 ? "EEXIST" : "ENOTDIR", "mkdir", name); break; }
    if ((found as HostRefusal).code !== "ENOENT") _fail((found as HostRefusal).code, "mkdir", name);
    missing.push(at);
  }
  // Another process may be making the same ones.
  for (const at of missing.reverse()) { const made = __bless_file(null, "mkdir", at, mode); if (made !== null && (made as HostRefusal).code !== "EEXIST") _fail((made as HostRefusal).code, "mkdir", name); }
  return missing[0];
};
export const mkdtempSync = (prefix: Path, options?: unknown): string | Buffer => {
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const name = _path(prefix, "prefix") + [...crypto.getRandomValues(new Uint8Array(6))].map((n) => letters[n % letters.length]).join("");
  mkdirSync(name, 0o700);
  return _named(name, options);
};
declare const crypto: { getRandomValues: (bytes: Uint8Array) => Uint8Array };
interface ListOptions { encoding?: Encoding; withFileTypes?: boolean; recursive?: boolean }
export const readdirSync = (path: Path, options?: string | ListOptions | null): (string | Buffer | Dirent)[] => {
  const name = _path(path), given: ListOptions = typeof options === "string" ? { encoding: options } : options ?? {};
  const out: (string | Buffer | Dirent)[] = [];
  const visit = (dir: string, below: string): void => {
    for (const [leaf, kind] of _ask("list", "scandir", [name], _full(dir)) as [string, string][]) {
      out.push(given.withFileTypes ? new Dirent(leaf, kind, dir) : _named(below + leaf, given));
      if (given.recursive && kind === "dir") visit(`${dir}/${leaf}`, `${below}${leaf}/`);
    }
  };
  visit(name, "");
  return out;
};
export class Dir {
  declare path: string;
  #rest: Dirent[];
  constructor(path: string) { this.path = path; this.#rest = readdirSync(path, { withFileTypes: true }) as Dirent[]; }
  readSync(): Dirent | null { return this.#rest.shift() ?? null; }
  async read(): Promise<Dirent | null> { return this.readSync(); }
  closeSync(): void { this.#rest = []; }
  async close(): Promise<void> { this.closeSync(); }
  async *[Symbol.asyncIterator](): AsyncGenerator<Dirent> { for (let next = this.readSync(); next; next = this.readSync()) yield next; }
}
export const opendirSync = (path: Path): Dir => new Dir(_path(path));
interface CopyOptions { recursive?: boolean; force?: boolean; errorOnExist?: boolean; dereference?: boolean; filter?: (from: string, to: string) => boolean }
export const cpSync = (from: Path, to: Path, options: CopyOptions = {}): void => {
  const copy = (source: string, target: string): void => {
    if (options.filter && !options.filter(source, target)) return;
    const found = (options.dereference ? statSync : lstatSync)(source)!;
    if (found.isDirectory()) {
      if (!options.recursive) throw Object.assign(new Error(`Recursive option not enabled, cannot copy a directory: ${source}`), { code: "ERR_FS_EISDIR" });
      mkdirSync(target, { recursive: true });
      for (const name of readdirSync(source) as string[]) copy(`${source}/${name}`, `${target}/${name}`);
      return;
    }
    if (existsSync(target) && options.force === false) {
      if (options.errorOnExist) throw Object.assign(new Error(`Target already exists: ${target}`), { code: "ERR_FS_CP_EEXIST" });
      return;
    }
    mkdirSync(target.slice(0, Math.max(target.lastIndexOf("/"), 0)) || ".", { recursive: true });
    if (found.isSymbolicLink()) { rmSync(target, { force: true }); symlinkSync(readlinkSync(source) as string, target); } else copyFileSync(source, target);
  };
  copy(_path(from, "src"), _path(to, "dest"));
};

// ---------------------------------------------------------------------------
// Streams
// ---------------------------------------------------------------------------

interface StreamOptions { flags?: unknown; mode?: unknown; fd?: number | { fd: number }; start?: number; end?: number; encoding?: string; autoClose?: boolean; emitClose?: boolean; highWaterMark?: number; signal?: unknown }
const _streamFd = ({ fd }: StreamOptions): number | null => typeof fd === "object" ? fd.fd : fd ?? null;
// Functions and not classes: old packages call them without `new`, and extend them with `ReadStream.call(this)`.
export interface ReadStream extends Readable { fd: number | null; path: Path; bytesRead: number; flags: unknown; close: (done?: (e?: unknown) => void) => void; open?: () => void }
export const ReadStream = function (this: ReadStream, path: Path, options?: string | StreamOptions): unknown {
  if (!(this instanceof ReadStream)) return new ReadStream(path, options);
  const given = _streamOptions(options);
  let at = given.start;
  Object.assign(this, { fd: _streamFd(given), path: given.fd === undefined ? _path(path) : path, flags: given.flags ?? "r", mode: given.mode ?? 0o666, start: given.start, end: given.end ?? Infinity, bytesRead: 0 });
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
  Object.assign(this, { fd: _streamFd(given), path: given.fd === undefined ? _path(path) : path, flags: given.flags ?? (given.start === undefined ? "w" : "r+"), mode: given.mode ?? 0o666, start: given.start, bytesWritten: 0 });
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
  _checked(given.encoding);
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
const _closeStream = (stream: { fd: number | null }, error: unknown, done: (e?: unknown) => void): void => {
  const { fd } = stream;
  stream.fd = null;
  try { if (fd !== null) closeSync(fd); } catch (e) { error ??= e; }
  done(error);
};
export const createReadStream = (path: Path, options?: string | StreamOptions): ReadStream => new ReadStream(path, options);
export const createWriteStream = (path: Path, options?: string | StreamOptions): WriteStream => new WriteStream(path, options);

// ---------------------------------------------------------------------------
// The same with a callback, and with a promise
// ---------------------------------------------------------------------------

type Callback = (error: unknown, ...values: unknown[]) => void;
type Any = (...args: never[]) => unknown;
const _withCallback = <T extends Any>(run: T, also?: (value: unknown, args: unknown[]) => unknown[]) => (...args: unknown[]): void => {
  const done = args.pop() as Callback;
  if (typeof done !== "function") throw invalidArgType("cb", "of type function", done);
  while (args.length > 0 && args.at(-1) === undefined) args.pop();
  let value: unknown;
  // An argument of the wrong type is the caller's mistake, and thrown at once.
  try { value = run(...args as never[]); } catch (e) {
    if (typeof (e as { code?: string }).code === "string" && (e as { code: string }).code.startsWith("ERR_INVALID_ARG")) throw e;
    setImmediate(() => { done(e); });
    return;
  }
  setImmediate(() => { done(null, ...(also?.(value, args) ?? (value === undefined ? [] : [value]))); });
};
const _withBuffer = (value: unknown, args: unknown[]): unknown[] => [value, args[1]];
/// `read(fd, buffer, offset, length, position, done)`, where everything between the first and the last may be missing.
const _reading = (fd: number, ...args: unknown[]): void => {
  const done = args.pop();
  if (typeof done !== "function") throw invalidArgType("cb", "of type function", done);
  let [buffer, ...rest] = args as [ArrayBufferView, ...unknown[]];
  if (!ArrayBuffer.isView(buffer) && (buffer === undefined || buffer === null || typeof buffer === "object") && rest.length === 0) {
    const given = (buffer ?? {}) as ReadOptions;
    buffer = given.buffer ?? Buffer.alloc(16384);
    rest = [given];
  }
  _withCallback(readSync, _withBuffer)(fd, buffer, ...rest, done);
};
export const access = _withCallback(accessSync), appendFile = _withCallback(appendFileSync), chmod = _withCallback(chmodSync), chown = _withCallback(chownSync),
  close = _withCallback(closeSync), copyFile = _withCallback(copyFileSync), cp = _withCallback(cpSync), fchmod = _withCallback(fchmodSync), fchown = _withCallback(fchownSync),
  fdatasync = _withCallback(fdatasyncSync), fstat = _withCallback(fstatSync), fsync = _withCallback(fsyncSync), ftruncate = _withCallback(ftruncateSync), futimes = _withCallback(futimesSync),
  lchmod = _withCallback(lchmodSync), lchown = _withCallback(lchownSync), link = _withCallback(linkSync), lstat = _withCallback(lstatSync), lutimes = _withCallback(lutimesSync),
  mkdir = _withCallback(mkdirSync), mkdtemp = _withCallback(mkdtempSync), open = _withCallback(openSync), opendir = _withCallback(opendirSync), read = _reading,
  readFile = _withCallback(readFileSync), readdir = _withCallback(readdirSync), readlink = _withCallback(readlinkSync), readv = _withCallback(readvSync, _withBuffer),
  realpath = Object.assign(_withCallback(realpathSync), { native: _withCallback(realpathSync) }), rename = _withCallback(renameSync), rm = _withCallback(rmSync), rmdir = _withCallback(rmdirSync),
  stat = _withCallback(statSync), symlink = _withCallback(symlinkSync), truncate = _withCallback(truncateSync), unlink = _withCallback(unlinkSync), utimes = _withCallback(utimesSync),
  write = _withCallback(writeSync, _withBuffer), writeFile = _withCallback(writeFileSync), writev = _withCallback(writevSync, _withBuffer);
/// `util.promisify` gives an object with both values.
const _promisedAs = (run: Any, count: string, thing: string): void => {
  Object.defineProperty(run, Symbol.for("nodejs.util.promisify.custom"), {
    value: (...args: unknown[]) => new Promise((resolve, reject) => {
      (run as (...all: unknown[]) => void)(...args, (e: unknown, n: unknown, on: unknown) => { if (e) reject(e as Error); else resolve({ [count]: n, [thing]: on }); });
    }),
  });
};
_promisedAs(read, "bytesRead", "buffer"); _promisedAs(readv, "bytesRead", "buffers"); _promisedAs(write, "bytesWritten", "buffer"); _promisedAs(writev, "bytesWritten", "buffers");
export const exists = (path: Path, done: (found: boolean) => void): void => {
  validateFunction(done, "cb");
  const found = existsSync(path); setImmediate(() => { done(found); }); };

const _later = <T extends Any>(run: T) => (...args: Parameters<T>): Promise<ReturnType<T>> => new Promise((resolve, reject) => {
  let value: unknown;
  try { value = run(...args); } catch (e) { setImmediate(() => { reject(e as Error); }); return; }
  setImmediate(() => { resolve(value as never); });
});
/// An open file of `fs.promises`.
export class FileHandle extends EventEmitter {
  fd: number;
  constructor(fd: number) { super(); this.fd = fd; }
  read(buffer: ArrayBufferView | ReadOptions = {}, offset?: number, length?: number, position?: number | null): Promise<{ bytesRead: number; buffer: ArrayBufferView }> {
    const given: ReadOptions = ArrayBuffer.isView(buffer) ? { buffer, offset, length, position } : buffer;
    const into = given.buffer ?? Buffer.alloc(16384);
    return _later(readSync)(this.fd, into, given.offset ?? 0, given.length, given.position).then((bytesRead) => ({ bytesRead, buffer: into }));
  }
  write(data: unknown, offset?: number | null, length?: number | string, position?: number | null): Promise<{ bytesWritten: number; buffer: unknown }> {
    return _later(writeSync)(this.fd, data, offset, length, position).then((bytesWritten) => ({ bytesWritten, buffer: data }));
  }
  readFile(options?: unknown) { return _later(readFileSync)(this.fd, options); }
  writeFile(data: unknown, options?: string | WriteOptions) { return _later(writeFileSync)(this.fd, data, options); }
  appendFile(data: unknown, options?: string | WriteOptions) { return this.writeFile(data, options); }
  stat(options?: StatOptions) { return _later(fstatSync)(this.fd, options); }
  truncate(length?: number) { return _later(ftruncateSync)(this.fd, length); }
  sync() { return _later(fsyncSync)(this.fd); }
  datasync() { return this.sync(); }
  chmod(mode: unknown) { return _later(fchmodSync)(this.fd, mode); }
  utimes(atime: unknown, mtime: unknown) { return _later(futimesSync)(this.fd, atime, mtime); }
  createReadStream(options?: StreamOptions) { return new ReadStream("", { ...options, fd: this.fd }); }
  createWriteStream(options?: StreamOptions) { return new WriteStream("", { ...options, fd: this.fd }); }
  readv(buffers: ArrayBufferView[], position?: number | null) { return _later(readvSync)(this.fd, buffers, position).then((bytesRead) => ({ bytesRead, buffers })); }
  writev(buffers: ArrayBufferView[], position?: number | null) { return _later(writevSync)(this.fd, buffers, position).then((bytesWritten) => ({ bytesWritten, buffers })); }
  chown(uid: number, gid: number) { return _later(fchownSync)(this.fd, uid, gid); }
  async close(): Promise<void> {
    if (this.fd < 0) return;
    const { fd } = this;
    this.fd = -1;
    await _later(closeSync)(fd);
    this.emit("close");
  }
  [Symbol.asyncDispose]() { return this.close(); }
}
export const promises = {
  access: _later(accessSync), appendFile: _later(appendFileSync), chmod: _later(chmodSync), chown: _later(chownSync), constants, copyFile: _later(copyFileSync), cp: _later(cpSync),
  lchmod: _later(lchmodSync), lchown: _later(lchownSync), link: _later(linkSync), lstat: _later(lstatSync), lutimes: _later(lutimesSync), mkdir: _later(mkdirSync), mkdtemp: _later(mkdtempSync),
  open: (path: Path, flags?: unknown, mode?: unknown) => _later(openSync)(path, flags, mode).then((fd) => new FileHandle(fd)), opendir: _later(opendirSync), readFile: _later((path: Path | FileHandle, options?: unknown) => readFileSync(path instanceof FileHandle ? path.fd : path, options)),
  readdir: _later(readdirSync), readlink: _later(readlinkSync), realpath: _later(realpathSync), rename: _later(renameSync), rm: _later(rmSync), rmdir: _later(rmdirSync), stat: _later(statSync),
  symlink: _later(symlinkSync), truncate: _later(truncateSync), unlink: _later(unlinkSync), utimes: _later(utimesSync),
  writeFile: _later((path: Path | FileHandle, data: unknown, options?: string | WriteOptions) => { writeFileSync(path instanceof FileHandle ? path.fd : path, data, options); }),
};

const _unwatched = (): never => { throw Object.assign(new Error("Watching files is not supported by Bless"), { code: "ERR_FEATURE_UNAVAILABLE_ON_PLATFORM" }); };
export const watch = _unwatched, watchFile = _unwatched, unwatchFile = (): void => {};

export default {
  constants, F_OK, R_OK, W_OK, X_OK, Stats, Dirent, Dir, ReadStream, WriteStream, FileReadStream: ReadStream, FileWriteStream: WriteStream, createReadStream, createWriteStream, promises, watch, watchFile, unwatchFile, exists, existsSync,
  accessSync, appendFileSync, chmodSync, chownSync, closeSync, copyFileSync, cpSync, fchmodSync, fchownSync, fdatasyncSync, fstatSync, fsyncSync, ftruncateSync, futimesSync, lchmodSync, lchownSync, linkSync,
  lstatSync, lutimesSync, mkdirSync, mkdtempSync, openSync, opendirSync, readFileSync, readSync, readdirSync, readlinkSync, readvSync, realpathSync, renameSync, rmSync, rmdirSync, statSync, symlinkSync,
  truncateSync, unlinkSync, utimesSync, writeFileSync, writeSync, writevSync,
  access, appendFile, chmod, chown, close, copyFile, cp, fchmod, fchown, fdatasync, fstat, fsync, ftruncate, futimes, lchmod, lchown, link, lstat, lutimes, mkdir, mkdtemp, open, opendir, read, readFile, readdir, readlink,
  readv, realpath, rename, rm, rmdir, stat, symlink, truncate, unlink, utimes, write, writeFile, writev,
};
