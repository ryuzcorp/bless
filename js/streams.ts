/// The web's streams are in Blood: pkg/bless/src/lib/streams*.blood.
const { disturbed: _disturbed, bytesStream: _bytesStream, closeBytes: _closeBytes, chunkBytes: _chunkBytes } = __ps_lib("streams", undefined, {
  TextDecoder: _TextDecoder,
  compress: typeof __bless_compress === "function" ? __bless_compress : undefined,
  hold: typeof __bless_hold === "function" ? __bless_hold : undefined,
}) as {
  disturbed: (stream: ReadableStream) => boolean;
  bytesStream: (bytes: Uint8Array) => ReadableStream;
  closeBytes: (controller: ReadableByteStreamController | ReadableStreamDefaultController) => void;
  chunkBytes: (chunk: unknown) => Uint8Array;
};
