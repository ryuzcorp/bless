/// The web's streams are in Blood: pkg/bless/src/lib/streams*.blood.
const { expectedLength: _expectedLength, disturbed: _disturbed, bytesStream: _bytesStream, closeBytes: _closeBytes, chunkBytes: _chunkBytes, configure: _configureStreams, teeBody: _teeBody, readNow: _readNow } = __ps_lib("streams", undefined, {
  TextDecoder,
  compress: typeof __bless_compress === "function" ? __bless_compress : undefined,
  hold: typeof __bless_hold === "function" ? __bless_hold : undefined,
}) as {
  expectedLength: (stream: ReadableStream) => number | undefined;
  disturbed: (stream: ReadableStream) => boolean;
  bytesStream: (bytes: Uint8Array) => ReadableStream;
  closeBytes: (controller: ReadableByteStreamController | ReadableStreamDefaultController) => void;
  chunkBytes: (chunk: unknown) => Uint8Array;
  /// What the reader's `read` gives, before the producer can run again. With `own`, bytes that it cannot change later.
  readNow: (reader: ReadableStreamDefaultReader, own: boolean) => Promise<ReadableStreamReadResult<unknown>>;
  teeBody: <T>(stream: ReadableStream<T>) => [ReadableStream<T>, ReadableStream<T>];
  configure: (writer: boolean, encoder: boolean, pipeBackward: boolean, independentTee: boolean) => void;
};
