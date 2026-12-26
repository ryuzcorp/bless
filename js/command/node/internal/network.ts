// What the network of pkg/bless/src/lib/ has from the rest: `net.blood`, `tls.blood` and `dns.blood` stand on it.
import { Buffer } from "node:buffer";
import { chmodSync, existsSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { loader } from "node:internal/command";
import { nextTick } from "node:internal/next_tick";
import { clearTimeout, setImmediate, setTimeout } from "node:timers";

const { events } = loader;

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
  unlink: (path: string) => { if (existsSync(path)) unlinkSync(path); },
  allow: (path: string, more: number) => { chmodSync(path, (statSync(path)!.mode & 0o777) | more); },
  /// Nothing of a file that is not there.
  readText: (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : ""),
};
