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
const _navigator = { userAgent: "Cloudflare-Workers", language: "en", languages: ["en"], hardwareConcurrency: 1, platform: "" };

_defineGlobals({ SubtleCrypto, reportError });
