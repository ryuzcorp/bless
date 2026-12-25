// The web's names that the VM or `web.ts` has already.
/// Clones as text, for what is stored or goes to another process, and ports: pkg/bless/src/lib/{clone,clone_text,messages}.blood. `special` may
/// say how to write an object that is none of the language's, and make it again.
interface PortState { peer: PortState | null; port: MessagePort | null; waiting: Message[]; started: boolean; send?: (message: Message) => void }
interface Message { data: unknown; ports: MessagePort[] }
const _cloneHost: { copy(object: object): object | undefined; inTurn?(run: () => void): void } = {
  copy: (object) => object instanceof CryptoKey ? _copyKey(object) : undefined,
};
const { encode: _encode, decode: _decode, newState: _newState, newPort: _newPort, stateOf: _portState, pass: _pass } = __ps_lib("clone", undefined, _cloneHost) as {
  encode(value: unknown, special?: (v: object) => { $: string } | undefined): string;
  decode(text: string, special?: (node: { $?: unknown }) => unknown): unknown;
  newState(): PortState; newPort(state: PortState): MessagePort; stateOf(port: object): PortState; pass(to: PortState, message: Message): void;
};
const _plainAtob = atob, _plainBtoa = btoa;
const _atob = function atob(data: unknown): string {
  if (arguments.length === 0) throw new TypeError("atob requires 1 argument");
  const text = `${data}`;
  try { return _plainAtob(text); } catch {
    throw new DOMException("atob() called with invalid base64-encoded data. (Only whitespace, '+', '/', alphanumeric ASCII, and up to two terminal '=' signs when the input data length is divisible by 4 are allowed.)", "InvalidCharacterError");
  }
};
const _btoa = function btoa(data: unknown): string {
  if (arguments.length === 0) throw new TypeError("btoa requires 1 argument");
  const text = `${data}`;
  try { return _plainBtoa(text); } catch {
    throw new DOMException("btoa() can only operate on characters in the Latin1 (ISO/IEC 8859-1) range.", "InvalidCharacterError");
  }
};
const _navigator = { userAgent: "Cloudflare-Workers", language: "en", languages: ["en"], hardwareConcurrency: 1, platform: "" };

_defineGlobals({
  TextEncoder, TextDecoder, URL, URLSearchParams, Headers, SubtleCrypto, WebAssembly, reportError, atob: _atob, btoa: _btoa,
});
