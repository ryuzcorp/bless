const ż = (a) => a + 1; function g(x) { return x }
class A { m() { return 1 } static s = 2; get q() { return 5 } }
console.log(String(ż), "|", String(g), "|", String(A), "|", String(A.prototype.m), "|", `${() => 5}`);
const Async = Object.getPrototypeOf(async function* () {});
console.log(typeof Async.prototype, Object.getPrototypeOf(async function* () {}.prototype) === Async.prototype);
Error.prepareStackTrace = (_, sites) => sites;
const [site] = new Error("x").stack;
console.log(site.getFileName() === __filename, site.getLineNumber());
delete Error.prepareStackTrace;
console.log(new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])) instanceof WebAssembly.Module);
