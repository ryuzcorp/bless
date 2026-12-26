// `pipeline` and `compose`, implemented in Blood: pkg/bless/src/lib/node_pipeline.blood.
import { type AnyFn } from "node:internal/errors";
import { type Duplex } from "node:internal/stream_duplex";
import { nativeStreams } from "node:internal/stream_state";

export interface PipelineOptions {
  signal?: AbortSignal;
  end?: boolean;
}

export const runPipeline = nativeStreams.runPipeline as (given: unknown[], callback: AnyFn, options?: PipelineOptions) => unknown;
export const pipeline = nativeStreams.pipeline as (...streams: unknown[]) => unknown;
export const pipelinePromise = nativeStreams.pipelinePromise as (...streams: unknown[]) => Promise<unknown>;
export const compose = nativeStreams.compose as (...given: unknown[]) => Duplex;
