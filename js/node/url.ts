// `node:url`. Implementation: pkg/bless/src/lib/url.blood.
import { Buffer } from "node:buffer";
import { fail } from "node:internal/codes";
import "node:querystring";
import "node:punycode";

interface UrlModule {
  Url: new () => Record<string, unknown>;
  parse: (url: string, parseQueryString?: boolean, slashesDenoteHost?: boolean) => Record<string, unknown>;
  resolve: (source: string, relative: string) => string;
  resolveObject: (source: string | Record<string, unknown>, relative: string | Record<string, unknown>) => Record<string, unknown>;
  format: (urlObject: string | Record<string, unknown>, options?: Record<string, unknown>) => string;
  URL: { new (url: string, base?: string): unknown; canParse: (url: string, base?: string) => boolean; parse: (url: string, base?: string) => unknown };
  URLSearchParams: { new (init?: unknown): unknown };
  URLPattern: unknown;
  domainToASCII: (domain: unknown) => string;
  domainToUnicode: (domain: unknown) => string;
  pathToFileURL: (path: string, options?: { windows?: boolean }) => unknown;
  fileURLToPath: (path: unknown, options?: { windows?: boolean }) => string;
  fileURLToPathBuffer: (path: unknown, options?: { windows?: boolean }) => Buffer;
  urlToHttpOptions: (url: unknown) => Record<string, unknown>;
}

const made = __ps_lib("url", fail, Buffer.prototype) as UrlModule;
export const {
  Url, parse, resolve, resolveObject, format,
  domainToASCII, domainToUnicode, pathToFileURL, fileURLToPath, fileURLToPathBuffer, urlToHttpOptions,
} = made;
export const URL = made.URL;
export const URLSearchParams = made.URLSearchParams;
export const URLPattern = made.URLPattern;
export default made;
