// `console`, which prints as Node's does: to the standard streams, or to those that it is given.
import type { formatWithOptions as FormatWithOptions, inspect as Inspect } from "node:util";

interface Output { write: (text: string) => unknown; isTTY?: boolean }
interface ConsoleOptions { stdout: Output; stderr?: Output; colorMode?: boolean | "auto"; groupIndentation?: number; inspectOptions?: Record<string, unknown> }

declare const process: { getBuiltinModule: (name: string) => { formatWithOptions: typeof FormatWithOptions; inspect: typeof Inspect }; stdout: Output; stderr: Output; env: Record<string, string | undefined> };
declare const performance: { now: () => number };

// Most programs print text only, and the rest is a lot to load.
const formatWithOptions: typeof FormatWithOptions = (...args) => process.getBuiltinModule("node:util").formatWithOptions(...args);
const inspect = (...args: Parameters<typeof Inspect>): string => process.getBuiltinModule("node:util").inspect(...args);

const _isPlain = (args: unknown[]): args is string[] => args.every((arg) => typeof arg === "string") && !(args[0] as string | undefined)?.includes("%");

const _table = (rows: string[][]): string => {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)) + 2);
  const line = (left: string, middle: string, right: string): string => left + widths.map((width) => "─".repeat(width)).join(middle) + right;
  const cells = (row: string[]): string => `│${row.map((cell, i) => ` ${cell.padEnd(widths[i] - 1)}`).join("│")}│`;
  return [line("┌", "┬", "┐"), cells(rows[0]), line("├", "┼", "┤"), ...rows.slice(1).map(cells), line("└", "┴", "┘")].join("\n");
};

export class Console {
  constructor(options: ConsoleOptions | Output, errors?: Output) {
    const given: ConsoleOptions = "stdout" in options ? options : { stdout: options, stderr: errors };
    const outputs = { 1: () => given.stdout, 2: () => given.stderr ?? given.stdout };
    const counts = new Map<string, number>(), started = new Map<string, number>();
    let indent = "";
    const print = (to: 1 | 2, args: unknown[]): void => {
      const out = outputs[to]();
      const isColored = given.colorMode === true || (given.colorMode !== false && !_isPlain(args) && out.isTTY === true && process.env.NO_COLOR === undefined);
      let text = _isPlain(args) ? args.join(" ") : formatWithOptions({ colors: isColored, ...given.inspectOptions }, ...args);
      if (indent !== "") text = indent + text.replaceAll("\n", `\n${indent}`);
      out.write(`${text}\n`);
    };
    const took = (label: string): string => {
      const ms = performance.now() - started.get(label)!;
      return ms >= 1000 ? `${label}: ${(ms / 1000).toFixed(3)}s` : `${label}: ${Number(ms.toFixed(3))}ms`;
    };
    const log = (...args: unknown[]): void => { print(1, args); };
    const error = (...args: unknown[]): void => { print(2, args); };
    const group = (...args: unknown[]): void => {
      if (args.length > 0) log(...args);
      indent += " ".repeat(given.groupIndentation ?? 2);
    };
    Object.assign(this, {
      log, info: log, debug: log, error, warn: error,
      dir: (value: unknown, options?: Record<string, unknown>) => { log(inspect(value, { customInspect: false, ...options } as never)); },
      dirxml: log,
      trace: (...args: unknown[]) => {
        const at = new Error().stack?.split("\n").slice(2).join("\n") ?? "";
        error(`Trace${args.length > 0 ? `: ${formatWithOptions({}, ...args)}` : ""}\n${at}`);
      },
      assert: (ok: unknown, ...args: unknown[]) => {
        if (ok) return;
        if (typeof args[0] === "string") args[0] = `Assertion failed: ${args[0]}`; else args.unshift("Assertion failed");
        error(...args);
      },
      count: (label = "default") => { const n = (counts.get(`${label}`) ?? 0) + 1; counts.set(`${label}`, n); log(`${label}: ${n}`); },
      countReset: (label = "default") => { counts.delete(`${label}`); },
      time: (label = "default") => { started.set(`${label}`, performance.now()); },
      timeLog: (label = "default", ...args: unknown[]) => { if (started.has(`${label}`)) log(took(`${label}`), ...args); },
      timeEnd: (label = "default") => { if (started.has(`${label}`)) { log(took(`${label}`)); started.delete(`${label}`); } },
      group, groupCollapsed: group, groupEnd: () => { indent = indent.slice(given.groupIndentation ?? 2); },
      table: (data: unknown, only?: string[]) => {
        if (data === null || typeof data !== "object") { log(data); return; }
        const rows = data instanceof Map ? [...data] : data instanceof Set ? [...data].map((v, i) => [i, v]) : Object.entries(data);
        const shown = (v: unknown): string => inspect(v, { depth: 0 } as never);
        const keys = new Set<string>();
        for (const [, row] of rows) if (row !== null && typeof row === "object") for (const key of Object.keys(row)) keys.add(key);
        const columns = only ?? [...keys], hasValues = rows.some(([, row]) => row === null || typeof row !== "object");
        log(_table([
          ["(index)", ...columns, ...(hasValues ? ["Values"] : [])],
          ...rows.map(([index, row]) => {
            const isObject = row !== null && typeof row === "object";
            return [String(index), ...columns.map((key) => isObject && key in row ? shown((row as Record<string, unknown>)[key]) : ""), ...(hasValues ? [isObject ? "" : shown(row)] : [])];
          }),
        ]));
      },
      clear: () => { if (outputs[1]().isTTY && process.env.TERM !== "dumb") outputs[1]().write("\x1b[1;1H\x1b[0J"); },
      timeStamp() {}, profile() {}, profileEnd() {},
    });
  }
}
// As Node's, it may be called without `new`, and has the class itself as a property.
const _console = new Console({ get stdout() { return process.stdout; }, get stderr() { return process.stderr; } });
Object.assign(_console, { Console });
export default _console;
