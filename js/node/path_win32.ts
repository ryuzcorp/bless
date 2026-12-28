// `node:path/win32`.
import { win32 } from "node:internal/path";

export const {
  sep, delimiter, normalize, join, resolve, isAbsolute, relative, dirname, basename, extname, format, parse, toNamespacedPath, _makeLong, matchesGlob, posix,
} = win32;
export { win32 };
export default win32;
