/// `WebSocket` of the command. What it does is in Blood: pkg/bless/src/lib/websocket.blood.
import { host } from "node:internal/network";

/// What `new WebSocket` takes: the url, and the protocols or `{ protocols, headers }`.
type Options = string | string[] | { protocols?: string | string[]; headers?: HeadersInit };
const libs = __ps_lib("websocket", undefined, {
  host,
  /// The headers of `HeadersInit`, as `new Headers` has them: an array of pairs.
  normalizeHeaders: (init: unknown): [string, string][] => [...new Headers(init as HeadersInit)],
}) as Record<string, unknown>;
export const WebSocket = libs.WebSocket as new (url: string, options?: Options) => unknown;
