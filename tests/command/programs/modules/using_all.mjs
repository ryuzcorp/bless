export const log = [];
const resource = (name) => ({
    name,
    [Symbol.dispose]() { log.push(name, later); },
    async [Symbol.asyncDispose]() { await null; log.push(`${name} later`); },
});
using a = resource('a');
await using b = resource('b');
export const later = read();
function read() { return a.name + b.name; }
export class Named { name = a.name; }
export default function () { return new Named().name; }
log.push('end');
