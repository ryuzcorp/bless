// `node:v8`: the serialization of V8, in Blood: pkg/bless/src/lib/v8.blood.
import { Buffer } from "node:buffer";

interface Serializer {
  writeHeader(): void;
  writeValue(value: unknown): void;
  writeUint32(value: number): void;
  writeUint64(high: number, low: number): void;
  writeDouble(value: number): void;
  writeRawBytes(buffer: Uint8Array): void;
  transferArrayBuffer(id: number, buffer: ArrayBuffer): void;
  releaseBuffer(): Buffer;
  _setTreatArrayBufferViewsAsHostObjects(from: boolean): void;
  _getDataCloneError(message?: string): unknown;
}
interface Deserializer {
  readHeader(): boolean;
  readValue(): unknown;
  readUint32(): number;
  readUint64(): [number, number];
  readDouble(): number;
  readRawBytes(length: number): Buffer;
  transferArrayBuffer(id: number, buffer: ArrayBuffer): void;
  getWireFormatVersion(): number;
}
interface Native {
  Serializer: new () => Serializer;
  Deserializer: new (data: Uint8Array) => Deserializer;
  DefaultSerializer: new () => Serializer;
  DefaultDeserializer: new (data: Uint8Array) => Deserializer;
  serialize: (value: unknown) => Buffer;
  deserialize: (value: Uint8Array) => unknown;
  getHeapStatistics: () => Record<string, number>;
  getHeapSpaceStatistics: () => Array<Record<string, number | string>>;
  cachedDataVersionTag: () => number;
  setFlagsFromString: (flags: string) => void;
}
const native = __ps_lib("node/v8") as Native;
export const {
  Serializer, Deserializer, DefaultSerializer, DefaultDeserializer, serialize, deserialize,
  getHeapStatistics, getHeapSpaceStatistics, cachedDataVersionTag, setFlagsFromString,
} = native;
export default { serialize, deserialize, Serializer, Deserializer, DefaultSerializer, DefaultDeserializer, getHeapStatistics, getHeapSpaceStatistics, cachedDataVersionTag, setFlagsFromString };
