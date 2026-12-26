/// The web's streams are in Blood: pkg/bless/src/lib/streams*.blood.
const { expectedLength: _expectedLength, disturbed: _disturbed, bytesStream: _bytesStream, closeBytes: _closeBytes, chunkBytes: _chunkBytes, cancelBranchesAlone: _cancelBranchesAlone } = __ps_lib("streams", undefined, {
  TextDecoder,
  compress: typeof __bless_compress === "function" ? __bless_compress : undefined,
  hold: typeof __bless_hold === "function" ? __bless_hold : undefined,
}) as {
  expectedLength: (stream: ReadableStream) => number | undefined;
  disturbed: (stream: ReadableStream) => boolean;
  bytesStream: (bytes: Uint8Array) => ReadableStream;
  closeBytes: (controller: ReadableByteStreamController | ReadableStreamDefaultController) => void;
  chunkBytes: (chunk: unknown) => Uint8Array;
  /// As in Workers, cancelling one branch of `tee()` does not wait for the other from now on: `await response.clone().body.cancel()`
  /// would never end.
  cancelBranchesAlone: () => void;
};
