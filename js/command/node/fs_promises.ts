import { promises } from "node:fs";

export const {
  access, appendFile, chmod, chown, constants, copyFile, cp, lchmod, lchown, link, lstat, lutimes, mkdir, mkdtemp, open, opendir, readFile, readdir, readlink, realpath, rename, rm, rmdir, stat, symlink,
  truncate, unlink, utimes, watch, writeFile,
} = promises;
export default promises;
