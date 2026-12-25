// `node:string_decoder`. Implementation: pkg/bless/src/lib/string_decoder.blood.
import { Buffer } from "node:buffer";
import { fail } from "node:internal/codes";

export interface StringDecoder {
  encoding: string;
  readonly lastChar: Buffer;
  readonly lastNeed: number;
  readonly lastTotal: number;
  write(buf: unknown): string;
  end(buf?: unknown): string;
  text(buf: unknown, offset?: number): string;
}

interface StringDecoderCtor {
  new (encoding?: unknown): StringDecoder;
  (this: unknown, encoding?: unknown): void;
  prototype: StringDecoder;
}

const made = __ps_lib("string_decoder", fail, Buffer.prototype) as { StringDecoder: StringDecoderCtor };
export const StringDecoder = made.StringDecoder;
export default { StringDecoder };
