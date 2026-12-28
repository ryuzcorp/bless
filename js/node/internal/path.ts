// Both kinds of `node:path`. What they do is in Blood: pkg/bless/src/lib/path.blood.
import { fail } from "node:internal/codes";
import { notImplemented } from "node:internal/errors";

interface PathObject { dir?: string; root?: string; base?: string; name?: string; ext?: string }
interface Native {
  resolve: (...paths: string[]) => string;
  normalize: (path: string) => string;
  isAbsolute: (path: string) => boolean;
  join: (...paths: string[]) => string;
  relative: (from: string, to: string) => string;
  toNamespacedPath: (path: string) => string;
  _makeLong: (path: string) => string;
  dirname: (path: string) => string;
  basename: (path: string, suffix?: string) => string;
  extname: (path: string) => string;
  format: (path: PathObject) => string;
  parse: (path: string) => Required<PathObject>;
}
interface Path extends Native { matchesGlob: (path: string, pattern: string) => boolean; sep: string; delimiter: string; win32: Path; posix: Path }

/// A program that has a directory says so here.
export const where = { cwd: (): string => "/" };

const _path = (name: string, sep: string, delimiter: string): Path => ({
  ...__ps_lib(name, fail, () => where.cwd()) as Native,
  matchesGlob(_path: string, _pattern: string): boolean { throw notImplemented("path.matchesGlob"); },
  sep, delimiter, win32: null as unknown as Path, posix: null as unknown as Path,
});
export const posix = _path("path/posix", "/", ":"), win32 = _path("path/win32", "\\", ";");
posix.win32 = win32.win32 = win32;
posix.posix = win32.posix = posix;
export default { posix, win32, where };
