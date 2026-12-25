// `Blob`, `File` and `FormData` are in Blood: pkg/bless/src/lib/form.blood.
type BlobPart = string | ArrayBuffer | ArrayBufferView | Blob;
interface Blob {
  readonly size: number; readonly type: string;
  slice(from?: number, to?: number, type?: string): Blob;
  stream(): ReadableStream; bytes(): Promise<Uint8Array>; arrayBuffer(): Promise<ArrayBuffer>; text(): Promise<string>;
}
interface File extends Blob { readonly name: string; readonly lastModified: number }
interface FormData extends Iterable<[string, string | File]> {
  append(name: string, value: unknown, filename?: string): void; set(name: string, value: unknown, filename?: string): void;
  delete(name: string): void; get(name: string): string | File | null; getAll(name: string): (string | File)[]; has(name: string): boolean;
}
const { Blob, File, FormData, sameBlob: _sameBlob } = __ps_lib("form", undefined, { ReadableStream }) as {
  Blob: new (parts?: Iterable<BlobPart>, options?: { type?: unknown }) => Blob;
  File: new (parts: Iterable<BlobPart>, name: unknown, options?: { type?: unknown; lastModified?: unknown }) => File;
  FormData: new () => FormData;
  /// Another object with what this one has.
  sameBlob<T extends Blob>(blob: T): T;
};
