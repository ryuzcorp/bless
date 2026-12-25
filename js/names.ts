// The names a program sees beyond the VM's own. js/command/start.ts adds those of Node.
_defineGlobals({
  crypto, performance, Blob, File, FormData, CryptoKey,
  setTimeout, setInterval, clearTimeout, clearInterval, queueMicrotask,
  Event, EventTarget, CustomEvent, MessageEvent, CloseEvent, ErrorEvent, DOMException, AbortController, AbortSignal,
  ReadableStream, ReadableStreamDefaultReader, ReadableStreamDefaultController,
  ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController,
  WritableStream, WritableStreamDefaultWriter, WritableStreamDefaultController,
  TransformStream, TransformStreamDefaultController, CountQueuingStrategy, ByteLengthQueuingStrategy,
  TextEncoderStream, TextDecoderStream, CompressionStream, DecompressionStream, URLPattern, MessageChannel, MessagePort,
  navigator: _navigator,
});
