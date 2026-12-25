// The three standard streams of a process. Each is made when it is first asked for: most programs only print.
import { Writable } from "node:stream";
import { Pipe, PipeStream } from "node:internal/pipe";

const _failed = (code: string, syscall: string): Error => Object.assign(new Error(`${code}: ${syscall}`), { code, syscall });
const _isTerminal = (fd: number): boolean => __bless_file(null, "isTerminal", fd) === true;

declare const process: { env: Record<string, string | undefined> };

/// How many bits of colour the terminal shows, after its own word and what is known of its name.
export const getColorDepth = (env: Record<string, string | undefined> = process.env): number => {
  const forced = env.FORCE_COLOR;
  if (forced !== undefined) return { "": 4, "1": 4, "true": 4, "2": 8, "3": 24 }[forced] ?? 1;
  if (env.NODE_DISABLE_COLORS || env.NO_COLOR || env.TERM === "dumb") return 1;
  if (env.TMUX || env.COLORTERM === "truecolor" || env.COLORTERM === "24bit" || /^(?:iTerm|ghostty|WezTerm|vscode)/i.test(env.TERM_PROGRAM ?? "")) return 24;
  if (/-256(?:color)?$/i.test(env.TERM ?? "")) return 8;
  return env.COLORTERM || /^(?:screen|xterm|vt100|vt220|rxvt|color|ansi|cygwin|linux)/i.test(env.TERM ?? "") ? 4 : 1;
};
export const hasColors = (count: unknown = 16, env?: Record<string, string | undefined>): boolean =>
  typeof count === "object" ? hasColors(16, count as Record<string, string | undefined>) : 2 ** getColorDepth(env) >= Number(count);

const _output = (fd: 1 | 2): Writable => {
  const stream = new Writable({
    decodeStrings: true,
    write(chunk: Uint8Array, _encoding: string, done: (error?: Error | null) => void) {
      const answer = __bless_file(chunk, "writeFile", fd);
      done(typeof answer === "object" && answer !== null ? _failed((answer as HostRefusal).code, "write") : null);
    },
  } as never);
  // Writes are done when they return, and nothing can close it.
  return Object.assign(stream, {
    fd, _type: "fs", destroySoon: () => {}, _destroy: (_e: unknown, done: (e?: unknown) => void) => { done(); },
    ...(_isTerminal(fd) ? { isTTY: true, columns: 80, rows: 24, getColorDepth, hasColors, getWindowSize: () => [80, 24] } : {}),
  });
};

const _input = (): PipeStream => {
  const stream = new PipeStream(new Pipe(0), { writable: false, start: false });
  // A program that has stopped listening does not wait for more.
  stream.on("pause", () => {
    stream._handle?.readStop();
    (stream as unknown as { _readableState: { reading: boolean } })._readableState.reading = false;
  });
  return Object.assign(stream, { fd: 0, ...(_isTerminal(0) ? { isTTY: true, isRaw: false, setRawMode: () => stream } : {}) });
};

const _lazy = (make: () => unknown): PropertyDescriptor => {
  let made: unknown;
  return { get: () => made ??= make(), enumerable: true, configurable: true };
};
export default Object.defineProperties({}, { stdin: _lazy(_input), stdout: _lazy(() => _output(1)), stderr: _lazy(() => _output(2)) });
