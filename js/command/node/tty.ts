// `node:tty`: implemented in Blood (pkg/bless/src/lib/tty.blood).
import "node:internal/stdio";

interface Native {
  isatty: (fd: unknown) => boolean;
  ReadStream: new (fd: number) => Record<string, unknown>;
  WriteStream: new (fd: number) => Record<string, unknown>;
}

const _tty = __ps_lib("node/tty") as Native;
export const { isatty, ReadStream, WriteStream } = _tty;
export default _tty;
