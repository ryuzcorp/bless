// `Blob`, `File` and `FormData` are in Blood: pkg/bless/src/lib/form.blood.
type BlobPart = string | ArrayBuffer | ArrayBufferView | Pick<Blob, "size" | "type">;
interface Blob {
  readonly size: number; readonly type: string;
  slice(from?: number, to?: number, type?: string): Blob;
  textStream(): ReadableStream<string>; stream(): ReadableStream<Uint8Array>; bytes(): Promise<Uint8Array>; arrayBuffer(): Promise<ArrayBuffer>; text(): Promise<string>;
}
interface File extends Blob { readonly name: string; readonly lastModified: number }
interface FormData extends Iterable<[string, string | File]> {
  append(name: string, value: unknown, filename?: string): void; set(name: string, value: unknown, filename?: string): void;
  delete(name: string): void; get(name: string): string | File | null; getAll(name: string): (string | File)[]; has(name: string): boolean;
}
const {
  Blob, File, FormData, sameBlob: _sameBlob, parseForm: _parseForm, encodeForm: _encodeForm, blobBytes: _blobBytes, blobOf: _blobOf,
} = __ps_lib("form") as {
  Blob: new (parts?: Iterable<BlobPart>, options?: { endings?: "transparent" | "native"; type?: unknown }) => Blob;
  File: new (parts: Iterable<BlobPart>, name: unknown, options?: { endings?: "transparent" | "native"; type?: unknown; lastModified?: unknown }) => File;
  FormData: new () => FormData;
  /// Another object with what this one has.
  sameBlob<T extends Blob>(blob: T): T;
  parseForm(type: string, bytes: Uint8Array): FormData;
  /// The form as a body, and its content type.
  encodeForm(form: FormData): [Uint8Array, string];
  /// What the blob stands on. Nobody may write to it.
  blobBytes(blob: Blob): Uint8Array;
  /// A blob that stands on these bytes, whatever its type looks like.
  blobOf(bytes: Uint8Array, type: string): Blob;
};
