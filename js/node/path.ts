// `node:path`: Node's own, `posix` by default and `win32` beside it.
import { posix, win32 } from "node:internal/path";

export { posix, win32 };
export const {
  sep, delimiter, normalize, join, resolve, isAbsolute, relative, dirname, basename, extname, format, parse, toNamespacedPath, _makeLong, matchesGlob,
} = posix;
export default posix;
