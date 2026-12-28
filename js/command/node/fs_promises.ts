// `node:fs/promises`: the promise half of `node:fs`, in Blood: pkg/bless/src/lib/glob.blood.
import { promises } from "node:fs";

export const {
  access, appendFile, chmod, chown, constants, copyFile, cp, glob, lchmod, lchown, link, lstat, lutimes, mkdir, mkdtemp, mkdtempDisposable, open, opendir,
  readFile, readdir, readlink, realpath, rename, rm, rmdir, stat, statfs, symlink, truncate, unlink, utimes, watch, writeFile,
} = promises;

export default promises;
