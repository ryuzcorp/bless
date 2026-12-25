// What only the command has: an engine that compiles while a program runs (pkg/bless/src/builtin/unit.blood), and the
// functions of pkg/command/host.blood.

declare function __ps_compile(source: string | Uint8Array, file: string, names?: string[] | 0): unknown;
declare function __ps_cells(count: number): unknown;
declare function __ps_bind(unit: unknown, cell: number, other: unknown, itsCell: number): void;
declare function __ps_cell_get(unit: unknown, cell: number): unknown;
declare function __ps_cell_set(unit: unknown, cell: number, value: unknown): void;
/// The promises that were rejected since the last call, and that nobody listens to.
declare function __ps_stack_hook(hook: (error: unknown, text: unknown) => unknown): void;
declare function __ps_rejections(): [promise: Promise<unknown>, reason: unknown][];

/// A refusal comes as an object with `code`, and a `message` where there is more to say.
interface HostRefusal { code: string; message?: string }
/// Operations on the disk, see pkg/command/files.blood.
declare function __bless_file(bytes: Uint8Array | null, operation: string, ...args: unknown[]): unknown;
/// Finding modules, see pkg/command/resolve.blood, and the text of those that are part of Bless.
declare function __bless_module(operation: "resolve" | "format" | "strip" | "transform" | "tsconfig" | "find" | "json" | "compiled", ...args: unknown[]): string | Uint8Array | null | HostRefusal;
/// Processes, pipes and signals, see pkg/command/processes.blood.
declare function __bless_process(bytes: Uint8Array | null, operation: string, ...args: unknown[]): unknown;
/// Sockets and TLS, see pkg/command/network.blood.
declare function __bless_net(bytes: Uint8Array | null, operation: string, ...args: unknown[]): unknown;
declare function __bless_system(operation: "exit" | "hostname" | "clock" | "kill" | "sleep" | "ref", ...args: unknown[]): unknown;

/// What the command knows of itself, for the modules of Node that are its own.
declare module "node:internal/command" {
  export const loader: {
    /// `performance` as the runtime has it.
    clock: { now: () => number; timeOrigin: number };
    VmURL: typeof URL;
    Module: unknown;
    exportsOf: (name: string) => unknown;
    names: string[];
    formatOf: (code: string, path: string) => string;
    registerHooks: (hooks: object) => object;
    syncBuiltins: () => void;
    clearUncaught: (handler: ((e: unknown) => void) | null) => void;
    events: {
      watch: (fd: number, readable: boolean, writable: boolean, isAwaited: boolean, run: (readable: boolean, writable: boolean) => void) => void;
      unwatch: (fd: number) => void;
      child: (pid: number, run: (code: number, signal: number) => void) => void;
    };
    cwd: () => string;
    encode: (value: unknown, special?: (v: object) => { $: string } | undefined) => string;
    decode: (text: string, special?: (node: { $?: unknown }) => unknown) => unknown;
    ports: {
      stateOf: (port: object) => PortState;
      newState: () => PortState;
      newPort: (state: PortState) => MessagePort;
      pass: (to: PortState, message: Message) => void;
      prototype: MessagePort;
      setTurn: (inTurn: (run: () => void) => void) => void;
    };
  };
}
