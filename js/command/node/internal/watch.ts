// `--watch`: runs the program in a process of its own, and again when a file changes that it loaded. The program tells
// which those are, with the messages that Node uses, because the hooks of tools such as Nub send them too.
import { spawn } from "node:child_process";
import { existsSync, watch } from "node:fs";
import { dirname, resolve } from "node:path";
import { clearTimeout, setTimeout } from "node:timers";
import { fileURLToPath } from "node:url";

interface Child {
  on(event: "message", listener: (message: unknown) => void): void;
  once(event: "exit", listener: (code: number | null) => void): void;
  removeAllListeners(event: string): void;
  kill(signal: string): void;
}
type Watch = (directory: string, options: object, listener: (event: string, name: string | null) => void) => unknown;

declare const process: {
  execPath: string; env: Record<string, string>; stdout: { isTTY?: boolean; write(text: string): void };
  once(event: string, listener: () => void): void; exit(code: number): never;
};

/** Changes that come together, as when an editor saves, restart it once. */
const SETTLE_MS = 100;

export function watchProgram(args: string[], main: string, paths: string[], keepsOutput: boolean): void {
  const files = new Set<string>([resolve(main)]);
  const directories = new Set<string>();
  let child: Child | undefined;
  let timer: Parameters<typeof clearTimeout>[0];
  const say = (text: string): void => { process.stdout.write(`${text}\n`); };

  const changed = (): void => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!keepsOutput && process.stdout.isTTY) process.stdout.write("\x1bc");
      say(`Restarting '${main}'`);
      if (child === undefined) { start(); return; }
      child.removeAllListeners("exit");
      child.once("exit", start);
      child.kill("SIGTERM");
    }, SETTLE_MS);
  };
  // The directory, because an editor may put another file in the place of the old one.
  const look = (directory: string, isAll: boolean): void => {
    if (directories.has(directory) || !existsSync(directory)) return;
    directories.add(directory);
    (watch as Watch)(directory, { recursive: isAll }, (_event, name) => {
      if (isAll || name !== null && files.has(resolve(directory, name))) changed();
    });
  };
  const add = (told: string): void => {
    const file = told.startsWith("file:") ? fileURLToPath(told) : told;
    if (!file.startsWith("/")) return;
    files.add(file);
    look(dirname(file), false);
  };

  const start = (): void => {
    child = spawn(process.execPath, args, {
      stdio: ["inherit", "inherit", "inherit", "ipc"],
      env: { ...process.env, WATCH_REPORT_DEPENDENCIES: "1" },
    }) as Child;
    child.on("message", (message: unknown) => {
      if (paths.length > 0 || typeof message !== "object" || message === null) return;
      const told = message as Record<string, unknown>;
      for (const kind of ["watch:require", "watch:import"]) {
        if (Array.isArray(told[kind])) told[kind].forEach((file) => { add(String(file)); });
      }
    });
    child.once("exit", (code) => {
      child = undefined;
      say(`${code === 0 ? "Completed" : "Failed"} running '${main}'. Waiting for file changes before restarting...`);
    });
  };

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      if (child === undefined) process.exit(0);
      child.removeAllListeners("exit");
      child.once("exit", () => process.exit(0));
      child.kill(signal);
    });
  }
  if (paths.length > 0) paths.forEach((path) => { look(resolve(path), true); });
  else add(resolve(main));
  start();
}
