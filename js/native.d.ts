/// The events and streams of the web, which are in Blood: pkg/bless/src/lib/{events,streams*}.blood.
interface EventInit { bubbles?: unknown; cancelable?: unknown; composed?: unknown }
interface EventListenerObject { handleEvent: (event: Event) => void }
type EventListener = ((event: Event) => void) | EventListenerObject;
interface AddEventListenerOptions { capture?: boolean; once?: boolean; signal?: AbortSignal }
declare class Event {
  static readonly NONE: 0; static readonly CAPTURING_PHASE: 1; static readonly AT_TARGET: 2; static readonly BUBBLING_PHASE: 3;
  constructor(type: string, options?: EventInit);
  readonly type: string; readonly bubbles: boolean; readonly cancelable: boolean; readonly composed: boolean;
  readonly target: EventTarget | null | undefined; readonly srcElement: EventTarget | null | undefined; readonly currentTarget: EventTarget | null | undefined;
  readonly eventPhase: number; readonly defaultPrevented: boolean; readonly timeStamp: number; readonly isTrusted: boolean;
  returnValue: boolean; cancelBubble: boolean;
  composedPath(): EventTarget[]; preventDefault(): void; stopPropagation(): void; stopImmediatePropagation(): void;
}
declare class CustomEvent extends Event { constructor(type: string, options?: EventInit & { detail?: unknown }); readonly detail: unknown }
interface MessageEventInit extends EventInit { data?: unknown; origin?: unknown; lastEventId?: unknown; source?: unknown; ports?: unknown }
declare class MessageEvent extends Event {
  constructor(type: string, options?: MessageEventInit);
  readonly data: unknown; readonly origin: string; readonly lastEventId: string; readonly source: unknown; readonly ports: unknown;
}
declare class CloseEvent extends Event {
  constructor(type: string, options?: EventInit & { code?: unknown; reason?: unknown; wasClean?: unknown });
  readonly code: unknown; readonly reason: string; readonly wasClean: boolean;
}
declare class ErrorEvent extends Event {
  constructor(type: string, options?: EventInit & { message?: unknown; filename?: unknown; lineno?: unknown; colno?: unknown; error?: unknown });
  readonly message: string; readonly filename: string; readonly lineno: unknown; readonly colno: unknown; readonly error: unknown;
}
declare class EventTarget {
  addEventListener(type: string, callback: unknown, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, callback: unknown, options?: boolean | { capture?: boolean }): void;
  dispatchEvent(event: Event): boolean;
}
declare class AbortSignal extends EventTarget {
  static abort(reason?: unknown): AbortSignal; static timeout(ms: number): AbortSignal; static any(signals: Iterable<unknown>): AbortSignal;
  readonly aborted: boolean; readonly reason: unknown; onabort: unknown;
  throwIfAborted(): void;
}
declare class AbortController { readonly signal: AbortSignal; abort(reason?: unknown): void }
declare class DOMException extends Error { constructor(message?: unknown, name?: unknown); readonly code: number }

interface URLPatternInit {
  protocol?: string; username?: string; password?: string; hostname?: string;
  port?: string; pathname?: string; search?: string; hash?: string; baseURL?: string;
}
interface URLPatternOptions { ignoreCase?: boolean }
type URLPatternInput = URLPatternInit | string;
interface URLPatternComponentResult { input: string; groups: { [key: string]: string | undefined } }
interface URLPatternResult {
  inputs: URLPatternInput[];
  protocol: URLPatternComponentResult; username: URLPatternComponentResult; password: URLPatternComponentResult;
  hostname: URLPatternComponentResult; port: URLPatternComponentResult; pathname: URLPatternComponentResult;
  search: URLPatternComponentResult; hash: URLPatternComponentResult;
}
declare class URLPattern {
  constructor(input?: URLPatternInput, baseURLOrOptions?: string | URLPatternOptions, options?: URLPatternOptions);
  test(input?: URLPatternInput, baseURL?: string): boolean;
  exec(input?: URLPatternInput, baseURL?: string): URLPatternResult | null;
  readonly protocol: string; readonly username: string; readonly password: string; readonly hostname: string;
  readonly port: string; readonly pathname: string; readonly search: string; readonly hash: string;
  readonly hasRegExpGroups: boolean;
}
interface QueuingStrategy<T = unknown> { highWaterMark?: number | bigint; size?: (chunk: T) => number | bigint }
interface QueuingStrategyInit { highWaterMark: number }
type ReadableStreamReadResult<T = unknown> = { done: false; value: T } | { done: true; value?: undefined };
interface ReadableStreamPipeOptions { preventClose?: boolean; preventAbort?: boolean; preventCancel?: boolean; signal?: AbortSignal }
interface ReadableWritablePair<R = unknown, W = unknown> { readable: ReadableStream<R>; writable: WritableStream<W> }
interface UnderlyingSource<R = unknown> {
  expectedLength?: number | bigint;
  type?: "" | "bytes";
  autoAllocateChunkSize?: number;
  start?(controller: ReadableStreamDefaultController<R> | ReadableByteStreamController): unknown;
  pull?(controller: ReadableStreamDefaultController<R> | ReadableByteStreamController): unknown;
  cancel?(reason?: unknown): unknown;
}
interface UnderlyingSink<W = unknown> {
  start?(controller: WritableStreamDefaultController): unknown;
  write?(chunk: W, controller: WritableStreamDefaultController): unknown;
  close?(): unknown;
  abort?(reason?: unknown): unknown;
}
interface Transformer<I = unknown, O = unknown> {
  start?(controller: TransformStreamDefaultController<O>): unknown;
  transform?(chunk: I, controller: TransformStreamDefaultController<O>): unknown;
  flush?(controller: TransformStreamDefaultController<O>): unknown;
  cancel?(reason?: unknown): unknown;
}
declare class ReadableStream<R = unknown> {
  static from<T = unknown>(asyncIterable: Iterable<T> | AsyncIterable<T>): ReadableStream<T>;
  constructor(underlyingSource?: UnderlyingSource<R>, strategy?: QueuingStrategy<R>);
  readonly locked: boolean;
  cancel(reason?: unknown): Promise<void>;
  getReader(options?: { mode?: undefined }): ReadableStreamDefaultReader<R>;
  getReader(options: { mode: "byob" }): ReadableStreamBYOBReader;
  pipeThrough<T>(transform: ReadableWritablePair<T, R>, options?: ReadableStreamPipeOptions): ReadableStream<T>;
  pipeTo(destination: WritableStream<R>, options?: ReadableStreamPipeOptions): Promise<void>;
  tee(): [ReadableStream<R>, ReadableStream<R>];
  values(options?: { preventCancel?: boolean }): AsyncIterableIterator<R>;
  [Symbol.asyncIterator](options?: { preventCancel?: boolean }): AsyncIterableIterator<R>;
}
declare class ReadableStreamDefaultReader<R = unknown> {
  constructor(stream: ReadableStream<R>);
  readonly closed: Promise<void>;
  cancel(reason?: unknown): Promise<void>;
  read(): Promise<ReadableStreamReadResult<R>>;
  releaseLock(): void;
}
declare class ReadableStreamBYOBReader {
  constructor(stream: ReadableStream<Uint8Array>);
  readonly closed: Promise<void>;
  cancel(reason?: unknown): Promise<void>;
  readAtLeast<T extends ArrayBufferView>(minElements: number, view: T): Promise<ReadableStreamReadResult<T>>;
  read<T extends ArrayBufferView>(view: T, options?: { min?: number }): Promise<ReadableStreamReadResult<T>>;
  releaseLock(): void;
}
declare class ReadableStreamDefaultController<R = unknown> {
  readonly desiredSize: number | null;
  close(): void;
  enqueue(chunk?: R): void;
  error(e?: unknown): void;
}
declare class ReadableByteStreamController {
  readonly byobRequest: ReadableStreamBYOBRequest | null;
  readonly desiredSize: number | null;
  close(): void;
  enqueue(chunk: ArrayBufferView): void;
  error(e?: unknown): void;
}
declare class ReadableStreamBYOBRequest {
  readonly view: ArrayBufferView | null;
  respond(bytesWritten: number): void;
  respondWithNewView(view: ArrayBufferView): void;
}
declare class WritableStream<W = unknown> {
  constructor(underlyingSink?: UnderlyingSink<W>, strategy?: QueuingStrategy<W>);
  readonly locked: boolean;
  abort(reason?: unknown): Promise<void>;
  close(): Promise<void>;
  getWriter(): WritableStreamDefaultWriter<W>;
}
declare class WritableStreamDefaultWriter<W = unknown> {
  constructor(stream: WritableStream<W>);
  readonly closed: Promise<void>;
  readonly desiredSize: number | null;
  readonly ready: Promise<void>;
  abort(reason?: unknown): Promise<void>;
  close(): Promise<void>;
  releaseLock(): void;
  write(chunk?: W): Promise<void>;
}
declare class WritableStreamDefaultController {
  readonly signal: AbortSignal;
  error(e?: unknown): void;
}
declare class TransformStream<I = unknown, O = unknown> {
  constructor(transformer?: Transformer<I, O>, writableStrategy?: QueuingStrategy<I>, readableStrategy?: QueuingStrategy<O>);
  readonly readable: ReadableStream<O>;
  readonly writable: WritableStream<I>;
}
declare class TransformStreamDefaultController<O = unknown> {
  readonly desiredSize: number | null;
  enqueue(chunk?: O): void;
  error(reason?: unknown): void;
  terminate(): void;
}
declare class CountQueuingStrategy {
  constructor(init: QueuingStrategyInit);
  readonly highWaterMark: number;
  readonly size: () => 1;
}
declare class ByteLengthQueuingStrategy {
  constructor(init: QueuingStrategyInit);
  readonly highWaterMark: number;
  readonly size: (chunk: ArrayBufferView) => number;
}
declare class TextEncoderStream {
  constructor();
  readonly encoding: string;
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<string>;
}
declare class TextDecoderStream {
  constructor(label?: string, options?: TextDecoderOptions);
  readonly encoding: string;
  readonly fatal: boolean;
  readonly ignoreBOM: boolean;
  readonly readable: ReadableStream<string>;
  readonly writable: WritableStream<ArrayBuffer | ArrayBufferView>;
}
declare class CompressionStream {
  constructor(format: string);
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<ArrayBuffer | ArrayBufferView>;
}
declare class DecompressionStream {
  constructor(format: string);
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<ArrayBuffer | ArrayBufferView>;
}
interface IdentityTransformStreamQueuingStrategy { highWaterMark?: number | bigint }
declare class IdentityTransformStream extends TransformStream<ArrayBuffer | ArrayBufferView, Uint8Array> {
  constructor(strategy?: IdentityTransformStreamQueuingStrategy);
}
declare class FixedLengthStream extends IdentityTransformStream {
  constructor(expectedLength: number | bigint, strategy?: IdentityTransformStreamQueuingStrategy);
}
/// Web Crypto: pkg/bless/src/lib/{crypto_keys,web_crypto}.blood.
interface KeyAlgorithm { name: string; [key: string]: unknown }
type JsonWebKey = Record<string, unknown>;
type CryptoBytes = ArrayBuffer | ArrayBufferView;
declare class CryptoKey {
  readonly type: string;
  readonly algorithm: KeyAlgorithm;
  readonly extractable: boolean;
  readonly usages: string[];
}
declare class SubtleCrypto {
  digest(algorithm: unknown, data: CryptoBytes): Promise<ArrayBuffer>;
  importKey(format: unknown, data: unknown, algorithm: unknown, extractable: unknown, usages: string[]): Promise<CryptoKey>;
  exportKey(format: unknown, key: CryptoKey): Promise<ArrayBuffer | JsonWebKey>;
  generateKey(algorithm: unknown, extractable: unknown, usages: string[]): Promise<CryptoKey | { privateKey: CryptoKey; publicKey: CryptoKey }>;
  sign(algorithm: unknown, key: CryptoKey, data: CryptoBytes): Promise<ArrayBuffer>;
  verify(algorithm: unknown, key: CryptoKey, signature: CryptoBytes, data: CryptoBytes): Promise<boolean>;
  encrypt(algorithm: unknown, key: CryptoKey, data: CryptoBytes): Promise<ArrayBuffer>;
  decrypt(algorithm: unknown, key: CryptoKey, data: CryptoBytes): Promise<ArrayBuffer>;
  wrapKey(format: unknown, key: CryptoKey, wrappingKey: CryptoKey, wrapAlgorithm: unknown): Promise<ArrayBuffer>;
  unwrapKey(format: unknown, wrappedKey: CryptoBytes, unwrappingKey: CryptoKey, unwrapAlgorithm: unknown, unwrappedKeyAlgorithm: unknown, extractable: unknown, keyUsages: string[]): Promise<CryptoKey>;
  deriveBits(algorithm: unknown, baseKey: CryptoKey, length?: number | null): Promise<ArrayBuffer>;
  deriveKey(algorithm: unknown, baseKey: CryptoKey, derivedKeyType: unknown, extractable: unknown, keyUsages: string[]): Promise<CryptoKey>;
  timingSafeEqual(a: CryptoBytes, b: CryptoBytes): boolean;
}
declare class DigestStream extends WritableStream {
  constructor(algorithm: unknown, strategy?: QueuingStrategy);
  readonly digest: Promise<ArrayBuffer>;
  readonly bytesWritten: bigint;
}
declare const crypto: {
  getRandomValues: <T extends ArrayBufferView>(view: T) => T;
  randomUUID: () => string;
  subtle: SubtleCrypto;
  DigestStream: typeof DigestStream;
};
