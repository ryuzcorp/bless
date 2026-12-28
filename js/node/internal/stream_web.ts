// Between Node streams and web streams: implemented in Blood (pkg/bless/src/lib/node_stream_web.blood).
import "node:internal/stream_state";
import { type Readable, type ReadableOptions } from "node:internal/stream_readable";
import { type NodeStream } from "node:internal/stream_state";
import { type Writable, type WritableOptions } from "node:internal/stream_writable";

interface StreamWebNative {
  webReadable: (from: unknown, options?: ReadableOptions) => Readable;
  webWritable: (to: unknown, options?: WritableOptions) => Writable;
  webDuplex: <T extends NodeStream>(pair: { readable: ReadableStream; writable: WritableStream }, options?: ReadableOptions & WritableOptions & { allowHalfOpen?: boolean }) => T;
  readableToWeb: (stream: NodeStream, options?: { strategy?: QueuingStrategy }) => ReadableStream;
  writableToWeb: (stream: NodeStream) => WritableStream;
  duplexToWeb: (stream: NodeStream) => { readable: ReadableStream; writable: WritableStream };
  setDuplex: (made: unknown) => void;
  ReadableStreamTee: (stream: ReadableStream) => [ReadableStream, ReadableStream];
}

export const { webReadable, webWritable, webDuplex, readableToWeb, writableToWeb, duplexToWeb, setDuplex, ReadableStreamTee } = __ps_lib("node_stream_web") as StreamWebNative;
