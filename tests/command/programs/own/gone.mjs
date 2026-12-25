// Every method of every view and of `Buffer`, while one of its arguments hands the bytes over: errors, and never a crash.
import { Buffer } from 'node:buffer';

let calls = 0;
for (const View of [Uint8Array, Int16Array, Float64Array, BigInt64Array, DataView, Buffer]) {
    const make = () => View === Buffer ? Buffer.from(new ArrayBuffer(64)) : new View(new ArrayBuffer(64));
    const names = new Set();
    for (let o = Object.getPrototypeOf(make()); o !== Object.prototype; o = Object.getPrototypeOf(o)) {
        for (const key of Reflect.ownKeys(o)) if (key !== 'constructor') names.add(key);
    }
    for (const name of names) for (let at = -1; at < 5; at++) for (const plain of [0, 1, 5n, 'ff']) for (const kind of [0, 1]) {
        const view = make();
        const detach = () => { if (!view.buffer.detached) view.buffer.transfer(); };
        const args = [plain, plain, plain, plain, plain];
        if (at < 0) detach();
        else if (kind === 0) args[at] = () => (detach(), plain);
        else args[at] = { valueOf: () => (detach(), plain), toString: () => (detach(), 'abab'), get length() { detach(); return 2; } };
        calls++;
        try { view[name](...args); } catch {}
    }
}
console.log('still here', calls > 5000);
