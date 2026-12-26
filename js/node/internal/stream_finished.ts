// `finished` and `addAbortSignal`, implemented in Blood: pkg/bless/src/lib/node_finished.blood.
import { type Done, nativeStreams, type Undo, validateSignal } from "node:internal/stream_state";

export interface FinishedOptions {
  readable?: boolean;
  writable?: boolean;
  error?: boolean;
  cleanup?: boolean;
  signal?: AbortSignal;
}

export { validateSignal };
export const finished = nativeStreams.finished as (stream: unknown, options: FinishedOptions | Done | null | undefined, callback?: Done) => Undo;
export const finishedPromise = nativeStreams.finishedPromise as (stream: unknown, options?: FinishedOptions | null) => Promise<void>;
export const addAbortSignal = nativeStreams.addAbortSignal as (signal: unknown, stream: unknown) => unknown;
