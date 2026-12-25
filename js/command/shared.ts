/// For js/command/node/internal/threads.ts.
const _ports = {
  stateOf: _portState, newState: _noState, newPort: _newPort, pass: _pass, prototype: MessagePort.prototype,
  setTurn: (inTurn: (run: () => void) => void): void => { _inTurn = inTurn; },
};

// ---------------------------------------------------------------------------
// `SharedArrayBuffer` and `Atomics`
//
// There is one thread, so a buffer that is shared is an ordinary one, and everything is atomic.
// ---------------------------------------------------------------------------

const _SharedArrayBuffer = class SharedArrayBuffer extends (ArrayBuffer as unknown as new (length: number) => object) {
  get byteLength(): number { return _bytesIn.call(this) as number; }
  get growable(): boolean { return false; }
  get maxByteLength(): number { return this.byteLength; }
  slice(from?: number, to?: number): SharedArrayBuffer {
    const part = _slice.call(this as never, from as number, to as number);
    const out = new SharedArrayBuffer(part.byteLength);
    new Uint8Array(out as unknown as ArrayBuffer).set(new Uint8Array(part));
    return out;
  }
  get [Symbol.toStringTag](): string { return "SharedArrayBuffer"; }
};
const _bytesIn = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
const _slice = ArrayBuffer.prototype.slice;
Object.setPrototypeOf(_SharedArrayBuffer.prototype, Object.prototype);

// No buffer changes its size.
Object.defineProperties(ArrayBuffer.prototype, {
  resizable: { get(this: ArrayBuffer) { _bytesIn.call(this); return false; }, configurable: true },
  maxByteLength: { get(this: ArrayBuffer) { return _bytesIn.call(this) as number; }, configurable: true },
  resize: { value: function resize() { throw new TypeError("Method ArrayBuffer.prototype.resize called on a buffer that is not resizable"); }, writable: true, configurable: true },
});

type Whole = Int32Array;
const _wholeOf = (view: unknown, at: unknown): number => {
  const tag = Object.prototype.toString.call(view);
  if (!ArrayBuffer.isView(view) || !/Int(?:8|16|32|64)Array\]$/.test(tag)) throw new TypeError("[object Array] is not an integer typed array.");
  const index = Math.trunc(Number(at)) || 0;
  if (index < 0 || index >= (view as Whole).length) throw new RangeError("Invalid atomic access index");
  return index;
};
const _changed = (change: (old: never, by: never) => unknown) => (view: Whole, at: number, by: number): number => {
  const index = _wholeOf(view, at), old = view[index];
  view[index] = change(old as never, (typeof old === "bigint" ? BigInt(by) : Math.trunc(by) || 0) as never) as number;
  return old;
};
const _Atomics = {
  add: _changed((a: number, b: number) => a + b), sub: _changed((a: number, b: number) => a - b), and: _changed((a: number, b: number) => a & b),
  or: _changed((a: number, b: number) => a | b), xor: _changed((a: number, b: number) => a ^ b), exchange: _changed((_: number, b: number) => b),
  load: (view: Whole, at: number): number => view[_wholeOf(view, at)],
  store: (view: Whole, at: number, value: number): number => {
    const index = _wholeOf(view, at);
    const stored = typeof view[index] === "bigint" ? BigInt(value) as unknown as number : Math.trunc(value) || 0;
    view[index] = stored;
    return stored;
  },
  compareExchange: (view: Whole, at: number, expected: number, value: number): number => {
    const index = _wholeOf(view, at), old = view[index];
    const [asked] = Reflect.construct(view.constructor as Int32ArrayConstructor, [[expected]]) as Whole;
    if (old === asked) view[index] = value;
    return old;
  },
  isLockFree: (size: number): boolean => size === 1 || size === 2 || size === 4 || size === 8,
  /// Nobody else could wake it.
  wait: (view: Whole, at: number, value: number, ms = Infinity): string => {
    if (view[_wholeOf(view, at)] !== value) return "not-equal";
    if (ms === Infinity) throw new Error("Atomics.wait would wait forever: there is no other thread");
    __bless_system("sleep", Math.max(0, Number(ms)));
    return "timed-out";
  },
  notify: (view: Whole, at: number): number => { _wholeOf(view, at); return 0; },
};
Object.defineProperty(_Atomics, Symbol.toStringTag, { value: "Atomics", configurable: true });
