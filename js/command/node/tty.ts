// `node:tty`: whether a descriptor is a terminal, and what a terminal can do.
import { ReadStream as FileReadStream, WriteStream as FileWriteStream } from "node:fs";
import { getColorDepth, hasColors } from "node:internal/stdio";

declare const process: { env: Record<string, string | undefined> };

export const isatty = (fd: unknown): boolean => Number.isInteger(fd) && (fd as number) >= 0 && (fd as number) <= 2147483647 && __bless_file(null, "isTerminal", fd) === true;

export class ReadStream extends FileReadStream {
  isRaw = false;
  isTTY = true;
  constructor(fd: number) { super("", { fd } as never); }
  setRawMode(on: boolean): this { this.isRaw = on; return this; }
}
export class WriteStream extends FileWriteStream {
  isTTY = true;
  columns = Number(process.env.COLUMNS) || 80;
  rows = Number(process.env.LINES) || 24;
  constructor(fd: number) { super("", { fd } as never); }
  getColorDepth(env?: Record<string, string | undefined>): number { return getColorDepth(env); }
  hasColors(count?: unknown, env?: Record<string, string | undefined>): boolean { return hasColors(count, env); }
  getWindowSize(): [number, number] { return [this.columns, this.rows]; }
}
export default { isatty, ReadStream, WriteStream };
