// What the network of pkg/bless/src/lib/ has from the rest: `net.blood`, `tls.blood` and `dns.blood` stand on it.
import { Buffer } from "node:buffer";
import { loader } from "node:internal/command";
import { nextTick } from "node:internal/next_tick";
import { clearTimeout, setImmediate, setTimeout } from "node:timers";

const { events } = loader;

/// `node:fs`, loaded when a file is first touched: importing it above would load the file system and its streams at
/// every start, for programs that never touch a file.
type Files = {
  existsSync(path: string): boolean;
  unlinkSync(path: string): void;
  statSync(path: string): { mode: number };
  chmodSync(path: string, mode: number): void;
  readFileSync(path: string, encoding: string): string;
};
let files: Files | undefined;
const fs = (): Files => (files ??= loader.exportsOf("fs") as Files);

export const host: Record<string, unknown> = {
  net: __bless_net,
  process: __bless_process,
  system: __bless_system,
  watch: events.watch,
  unwatch: events.unwatch,
  child: events.child,
  cwd: loader.cwd,
  bufferPrototype: Buffer.prototype,
  bytesOf: (text: string) => Buffer.from(text),
  random: Math.random,
  nextTick,
  later: setImmediate,
  /// The program does not wait for the one, but for the other.
  startTimer: (run: () => void, ms: number) => setTimeout(run, ms).unref(),
  startWait: setTimeout,
  stopTimer: clearTimeout,
  unlink: (path: string) => { if (fs().existsSync(path)) fs().unlinkSync(path); },
  allow: (path: string, more: number) => { fs().chmodSync(path, (fs().statSync(path).mode & 0o777) | more); },
  /// Nothing of a file that is not there.
  readText: (path: string) => (fs().existsSync(path) ? fs().readFileSync(path, "utf8") : ""),
};
