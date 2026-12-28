// The world outside the program: what the VM has of its own, and the functions and modules that whoever embeds it
// provides. It holds types only, and is never part of a program.

/// What the VM provides itself, beside the language. PsychoScript has these
/// but TypeScript's `ESNext` library does not, and `js/` must not load the
/// DOM library (it defines its own `Headers`, `Request`, ... globally).
declare class TextEncoder {
  encode(input?: string): Uint8Array;
  encodeInto(text: string, target: Uint8Array): { read: number; written: number };
}
interface TextDecoderOptions {
  fatal?: boolean;
  ignoreBOM?: boolean;
}
declare class TextDecoder {
  constructor(label?: string, options?: TextDecoderOptions);
  readonly encoding: string;
  readonly fatal: boolean;
  readonly ignoreBOM: boolean;
  decode(input?: ArrayBuffer | ArrayBufferView, options?: { stream?: boolean }): string;
}
declare class URL {
  constructor(url: string, base?: string);
  readonly href: string;
  readonly origin: string;
  protocol: string;
  username: string;
  password: string;
  host: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  readonly searchParams: URLSearchParams;
  hash: string;
  toString(): string;
  toJSON(): string;
}
declare class URLSearchParams {
  constructor(init?: string | [string, string][] | Record<string, string>);
  readonly size: number;
  append(name: string, value: string): void;
  delete(name: string, value?: string): void;
  get(name: string): string | null;
  getAll(name: string): string[];
  has(name: string, value?: string): boolean;
  set(name: string, value: string): void;
  sort(): void;
  toString(): string;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  entries(): IterableIterator<[string, string]>;
  forEach(callback: (value: string, key: string, parent: URLSearchParams) => void): void;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}
declare function structuredClone<T>(value: T, options?: { transfer?: Iterable<unknown> } | null): T;
interface MessagePort extends EventTarget {
  onmessage: EventListener | null;
  postMessage(message: unknown, options?: Iterable<unknown> | { transfer?: Iterable<unknown> }): void;
  start(): void;
  close(): void;
}
declare const MessagePort: { readonly prototype: MessagePort };
declare class MessageChannel { readonly port1: MessagePort; readonly port2: MessagePort }
declare function queueMicrotask(run: () => void): void;
declare function atob(text: string): string;
declare function btoa(text: string): string;
/// Base64 and hex on bytes: the VM's own, beyond TypeScript's `ESNext` library.
interface Uint8ArrayBase64Options {
  alphabet?: "base64" | "base64url";
  omitPadding?: boolean;
  lastChunkHandling?: "loose" | "strict" | "stop-before-partial";
}
interface Uint8ArrayConstructor {
  fromBase64(input: string, options?: Uint8ArrayBase64Options): Uint8Array;
  fromHex(input: string): Uint8Array;
}
interface Uint8Array {
  toBase64(options?: Uint8ArrayBase64Options): string;
  toHex(): string;
}
/// What `js/http.ts` builds requests and responses from. Like the others above,
/// the VM provides it: `js/` uses it but never defines it.
type HeadersInit = Headers | [string, string][] | Record<string, string>;
declare class Headers {
  constructor(init?: HeadersInit);
  getSetCookie(): string[];
  forEach<This = unknown>(callback: (this: This, value: string, key: string, parent: Headers) => void, thisArg?: This): void;
  entries(): IterableIterator<[string, string]>;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  get(name: string): string | null;
  set(name: string, value: string): void;
  has(name: string): boolean;
  append(name: string, value: string): void;
  delete(name: string): void;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}

/// `count` bytes of OS randomness, as base64.
declare function __bless_random(count: number): string;
/// One log line for the cell process, of `level`.
declare function __bless_log(level: string, message: string): void;
/// The VM's current async context: what `AsyncLocalStorage` runs install. `js/context.ts`
/// closes over these two; nothing else names them.
declare function __ps_async_ctx_get(): unknown;
declare function __ps_async_ctx_swap(next: unknown): unknown;
/// The functions of one part of the library that is written in Blood (pkg/bless/src/lib). `fail` throws Node's errors for all of them.
declare function __ps_lib(name: string, fail?: (code: string, ...args: unknown[]) => never, given?: unknown): unknown;
/// Runs the timer `id` after `delayMs`, or never when null.
declare function __bless_timer(id: number, delayMs: number | null): void;
/// Whether this VM holds something a snapshot cannot keep.
declare function __bless_hold(on: boolean): void;
/// The arithmetic of `crypto.subtle` in `pkg/crypto`: bytes as base64, a
/// boolean, or null when it cannot do that with these.
declare function __bless_crypto(
  data: Uint8Array,
  operation: string,
  ...params: unknown[]
): string | boolean | null;
/// Streaming `gzip`, `deflate` and `deflate-raw` in `pkg/compress`: `open` answers a slot
/// handle, `close` whether a closed decoder completed, `push` and `finish` a JSON
/// `{"d": base64 output, "m": more output waits}` answer, or `{e, m}` on refusal.
declare function __bless_compress(
  data: Uint8Array,
  operation: "open" | "push" | "finish" | "close",
  a?: string,
  b?: string,
): number | boolean | { d: string; m: boolean } | { e: string; m: string };

/// A line of the tables of `Intl`, pkg/intl/data.blood; whether there is such a table if `key` is empty.
/// With the table `=sort` the sort key of `text` for a collator, and with `=cut` where its characters, words or sentences end.
declare function __bless_intl(table: string, key: string, text?: string): unknown;
