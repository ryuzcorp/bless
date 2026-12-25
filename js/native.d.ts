/// The events of the web, which are in Blood: pkg/bless/src/lib/events.blood.
interface EventInit { bubbles?: unknown; cancelable?: unknown; composed?: unknown }
interface EventListenerObject { handleEvent: (event: Event) => void }
type EventListener = ((event: Event) => void) | EventListenerObject;
interface AddEventListenerOptions { capture?: unknown; once?: unknown; signal?: AbortSignal | null }
declare class Event {
  static readonly NONE: 0; static readonly CAPTURING_PHASE: 1; static readonly AT_TARGET: 2; static readonly BUBBLING_PHASE: 3;
  constructor(type: string, options?: EventInit);
  readonly type: string; readonly bubbles: boolean; readonly cancelable: boolean; readonly composed: boolean;
  readonly target: EventTarget | null; readonly srcElement: EventTarget | null; readonly currentTarget: EventTarget | null;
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
  removeEventListener(type: string, callback: unknown, options?: boolean | { capture?: unknown }): void;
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
