// Shared helpers for `node:querystring` and `node:url`. Implementation: pkg/bless/src/lib/querystring.blood.
import { fail } from "node:internal/codes";

interface Native {
  encodeStr: (str: string, noEscapeTable: Int8Array, hexTable: string[]) => string;
  hexTable: string[];
  isHexTable: Int8Array;
}
const native = __ps_lib("querystring/internal", fail) as Native;
export const { encodeStr, hexTable, isHexTable } = native;
