// Internal helpers for `node:url`. Implementation: pkg/bless/src/lib/url.blood.
import { fail } from "node:internal/codes";

interface InternalUrl {
  domainToASCII: (domain: unknown) => string;
  domainToUnicode: (domain: unknown) => string;
  fileURLToPath: (path: unknown, options?: { windows?: boolean }) => string;
  fileURLToPathBuffer: (path: unknown, options?: { windows?: boolean }) => Uint8Array;
  pathToFileURL: (filepath: string, options?: { windows?: boolean }) => URL;
  toPathIfFileURL: (fileURLOrPath: unknown) => unknown;
  isURL: (self: unknown) => boolean;
  urlToHttpOptions: (url: URL) => Record<string, unknown>;
  unsafeProtocol: Set<string>;
  hostlessProtocol: Set<string>;
  slashedProtocol: Set<string>;
}

const made = __ps_lib("url/internal", fail) as InternalUrl;
export const {
  domainToASCII, domainToUnicode, fileURLToPath, fileURLToPathBuffer, pathToFileURL, toPathIfFileURL, isURL, urlToHttpOptions,
  unsafeProtocol, hostlessProtocol, slashedProtocol,
} = made;
