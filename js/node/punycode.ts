// `node:punycode`. Implementation: pkg/bless/src/lib/punycode.blood.
import { fail } from "node:internal/codes";

interface PunycodeModule {
  version: string;
  ucs2: { decode: (text: string) => number[]; encode: (codes: number[]) => string };
  decode: (input: string) => string;
  encode: (input: string) => string;
  toASCII: (domain: string) => string;
  toUnicode: (domain: string) => string;
}

const punycode = __ps_lib("punycode", fail) as PunycodeModule;
export const { version, ucs2, decode, encode, toASCII, toUnicode } = punycode;
export default punycode;
