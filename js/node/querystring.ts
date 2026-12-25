// `node:querystring`. Implementation: pkg/bless/src/lib/querystring.blood.
import { Buffer } from "node:buffer";
import { fail } from "node:internal/codes";

type ParsedUrlQuery = Record<string, string | string[]>;
type ParsedUrlQueryInput = Record<string, unknown>;
interface ParseOptions { maxKeys?: number; decodeURIComponent?: (str: string) => string }
interface StringifyOptions { encodeURIComponent?: (str: string) => string }

interface QueryStringModule {
  unescapeBuffer: (s: string, decodeSpaces?: boolean) => Buffer;
  unescape: (s: string, decodeSpaces?: boolean) => string;
  escape: (str: unknown) => string;
  stringify: (obj?: ParsedUrlQueryInput, sep?: string, eq?: string, options?: StringifyOptions) => string;
  encode: (obj?: ParsedUrlQueryInput, sep?: string, eq?: string, options?: StringifyOptions) => string;
  parse: (str: string, sep?: string, eq?: string, options?: ParseOptions) => ParsedUrlQuery;
  decode: (str: string, sep?: string, eq?: string, options?: ParseOptions) => ParsedUrlQuery;
}

const QueryString = __ps_lib("querystring", fail, Buffer.prototype) as QueryStringModule;
export const { unescapeBuffer, unescape, escape, stringify, encode, parse, decode } = QueryString;
export default QueryString;
