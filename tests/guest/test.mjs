import { readFileSync } from 'node:fs';
import { Bless } from '../../js/guest/bless.mjs';

const wasm = await WebAssembly.compile(readFileSync(new URL('../../bin/bless.wasm', import.meta.url)));
const lines = [];
const bless = await Bless.open(wasm, {
    functions: { add: async (a, b) => a + b, refuse: () => { throw new Error('not today'); } },
    log: (level, line) => { lines.push(`${level}: ${line}`); },
});
const show = async (what, code, options) => {
    try { console.log(what, JSON.stringify(await bless.run(code, options))); } catch (e) { console.log(what, 'fails:', e.message.split('\n')[0]); }
};

await show('a value', 'export default [1 + 1, null, { a: "ü€😀" }]');
await show('no value', 'const a = 1');
await show('a timer', 'export default await new Promise((resolve) => { let n = 0; const every = setInterval(() => { if (++n === 3) { clearInterval(every); resolve(n); } }, 1); })');
await show('the host', 'export default [await add(2, 3), await refuse().catch((e) => e.message)]');
await show('modules', 'import { v } from "./a.mjs"; import data from "data" with { type: "json" }; const { w } = await import("b"); export default [v, data, w, import.meta.url]', {
    url: 'https://a.b/c/main.js',
    modules: { 'https://a.b/c/a.mjs': 'export * from "b"; export const v = 7;', b: 'export const w = 8;', data: '{"a":[1]}' },
});
await show('no such module', 'import "./none.mjs"');
await show('a mistake', 'let a = ;');
await show('an error', 'throw new TypeError("no")');
await show('the platform', `
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc')));
    let packed = 0;
    for await (const chunk of new Blob(['a'.repeat(1000)]).stream().pipeThrough(new CompressionStream('gzip'))) packed += chunk.length;
    export default [digest.toHex().slice(0, 8), packed > 0 && packed < 100, crypto.randomUUID().length, new URL('/x', 'http://a.b').href, new Date(0).toISOString(), structuredClone(new Map([[1, 2]])).get(1)];
`);
await show('time passes', 'const a = performance.now(); while (performance.now() - a < 20); const b = performance.now(); await new Promise((r) => setTimeout(r, 5)); export default performance.now() - b >= 5');
await show('what is left of the last one', 'export default typeof v');
await show('a deep recursion', 'const f = () => f() + 1; try { f(); } catch (e) { globalThis.kind = e.name; } export default kind');
await show('much memory', 'const all = []; for (let i = 0; i < 2e5; i++) all.push({ i, text: "x" + i }); export default all.length');
await bless.run('console.log("one", { a: 1 }); console.error("two"); Promise.reject(new Error("three")); setTimeout(() => { throw new Error("four"); }, 0); await new Promise((r) => setTimeout(r, 5));');
console.log(lines.map((line) => line.split('\n')[0]));

const other = await Bless.open(wasm);
console.log(await other.run('export default typeof add'));
const never = other.run('await new Promise(() => {})').catch((e) => e.message);
other.close();
console.log(await never);
bless.close();
