// Stream and promise operators, implemented in Blood: pkg/bless/src/lib/node_operators.blood.
import { type AnyFn } from "node:internal/errors";
import { nativeStreams } from "node:internal/stream_state";

export const streamOperators = nativeStreams.streamOperators as Record<string, AnyFn>;
export const promiseOperators = nativeStreams.promiseOperators as Record<string, AnyFn>;
