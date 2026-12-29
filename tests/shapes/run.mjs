// Random programs made of the shapes that the compiler fuses into single instructions, with values around them: what
// they give has to be what Node gives. `bin/bless tests/shapes/run.mjs [BLESS] [SEED]`; `node` in the path is Node.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const [bless = "bin/bless", start = "0"] = process.argv.slice(2);
const COUNT = 4000;
// Nub puts Bless in the place of `node`, and then this compares nothing.
if (spawnSync("node", ["-p", "process.versions.bless"], { encoding: "utf8" }).stdout.trim() !== "undefined") throw new Error("`node` is not Node");

// A generator of its own (mulberry32), so that a seed stays the same program.
let state = 0;
const random = () => {
    let t = (state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
};
const below = (n) => random() % n;
const pick = (...of) => of[below(of.length)];

function value(depth) {
    if (depth <= 0) return pick("i", "j", "n", "0", "1", "2", "7", "'q'", "s", "rows", "u8", "o", "h", "null", "undefined");
    const v = () => value(depth - 1);
    return pick(
        () => `rows[i][${below(4)}]`,
        () => `rows[${pick("i", "j")}][${pick("i", "j", "0", "1", "n", "i+1")}]`,
        () => `rows[i]?.[${below(3)}]`,
        () => `u8[${pick("i", "j", "i+1", "i&3", "j*2+1", "n")}]`,
        () => `s.charCodeAt(${pick("i", "j", "n", "0")})`,
        () => `[${v()}, ${v()}, ${v()}]`,
        () => `({ a: ${v()}, b: ${v()} }).a`,
        () => `(${v()} ${pick("===", "!==", "==", "!=", "<", ">=", "+", "-", "|", ">>", "&")} ${pick("0", "1", "2", v())})`,
        () => `(${v()} ? ${v()} : ${v()})`,
        () => `(${v()} && ${v()})`,
        () => `f(${v()}, ${v()})`,
        () => `f(${v()})`,
        () => `f()`,
        () => `f(${v()}, ${v()}, ${v()})`,
        () => `g(${v()}, ${v()})`,
        () => `m.add(${v()}, ${v()})`,
        () => `m.id(f(${v()}, ${v()}))`,
        () => `(n += f(${v()}, ${v()}))`,
        () => `(f(${v()}, ${v()}) ? 1 : 2)`,
        () => `\`\${${v()}}-\${${v()}}\``,
        () => `(h[i++] = ${v()})`,
        () => `(u8[i++] = ${v()})`,
        () => `(rows[i][1] = ${v()})`,
        () => `(o.p = ${v()})`,
        () => `(t += 'x' + ${pick("i", "j", "1", "n")})`,
    )();
}

// Many numbers close to each other become a table; doubles, holes, fallthrough and `default` in the middle are the hard part.
function choice(inner) {
    const first = below(9) - 4, step = pick(1, 1, 1, 2, 3);
    const cases = Array.from({ length: 5 + below(9) }, (_, at) => `case ${below(9) ? first + at * step : first}: out.push(${at}); ${below(3) ? "break;" : ""}`);
    if (below(4)) cases.splice(below(cases.length + 1), 0, `default: ${inner} ${below(2) ? "break;" : ""}`);
    if (!below(6)) cases.push(`case ${pick("'q'", "2.5", "n", "null")}: out.push("odd");`);
    return `switch (${pick("i", "j", "n", "i - 3", "j * 2", "-0", "1.5", "'1'", "NaN", "1e10", value(1))}) { ${cases.join(" ")} }`;
}

const KINDS = 16;

// Each way to call, with fewer and more arguments than are taken, on each kind of function: they share instructions.
function call(name) {
    const args = Array.from({ length: below(4) }, () => value(below(2))).join(", ");
    return pick(
        () => `${name}(${args});`,
        () => `out.push(${name}(${args}));`,
        () => `(() => { ${name}(${args}); })();`,
        () => `out.push((() => ${name}(${args}))());`,
        () => `out.push({ v: 3, ${name} }.${name}(${args}));`,
        () => `out.push(${name}.call(o${args && ", "}${args}), ${name}(...[${args}]));`,
        () => `out.push([1, 2].map(${name}));`,
        () => `{ const later = ${name}.bind(null, ${args || "i"}); out.push(later(j)); }`,
    )();
}

function statement(depth) {
    const inner = () => (depth > 0 ? statement(depth - 1) : "n++;");
    return pick(
        () => `if (${value(2)}) { ${inner()} } else { out.push(${value(1)}); }`,
        () => `for (let k${depth} = 0; k${depth} < 3; k${depth}++) { ${inner()} i = k${depth}; }`,
        () => `while (n ${pick("===", "!==")} ${below(3)} && j < 5) { j++; out.push(${value(2)}); }`,
        () => `h[i++] = ${value(2)};`,
        () => choice(inner()),
        () => `for (let c = -5; c < 12; c++) { const n = c; ${choice("out.push('d');")} }`,
        () => `t += 'e' + ${pick("i", "j", "n")};`,
        () => `o.p = ${value(2)};`,
        () => `out.push(${value(3)}, ${value(2)});`,
        () => `{ const q = kinds[${below(KINDS)}]; ${call("q")} ${call("q")} }`,
        () => `for (const q of [kinds[${below(KINDS)}], kinds[${below(KINDS)}]]) { ${call("q")} }`,
        () => `try { out.push(g(i, j), m.add(i, n)); } catch (e) { out.push(e.constructor.name); }`,
    )();
}

const programs = Array.from({ length: COUNT }, (_, at) => {
    state = Math.imul(Number(start) + at + 1, 0x9e3779b1);
    return `show(() => {
    const rows = [[1, 2], ["a", 3.5], [null, { z: 1 }], new Uint8Array([9, 8, 300])], u8 = new Uint8Array([5, 6, 7, 8]);
    const f = (a, b) => [b, a], s = "hey", h = [], o = { p: 0 }, out = [];
    const g = (a, b) => { if (a === 7) throw new RangeError("boom"); return (a ?? 0) - (b ?? 0); };
    const m = { add(x, y) { return (x ?? 0) + (y ?? 0); }, id(z) { return z; } };
    const kinds = functions(out);
    let i = ${below(4)}, j = ${below(4)}, n = ${below(3)}, t = "";
    ${Array.from({ length: 5 }, () => statement(2)).join("\n    ")}
    return [out, i, j, n, t, h.slice(0, 20), o, rows, u8];
});`;
});
const show = `function functions(out) {
    class Above { constructor() { this.v = 1; } over(a) { return [this.v, a]; } }
    class Below extends Above {
        #own = 2;
        constructor(more) {
            super();
            this.none = () => { out.push(this.v); };
            this.one = (a) => { const b = a, c = b; out.push(c, this.#own); return c; };
            this.two = (a, b = 7) => [this.v, a, b];
            this.within = (a) => ((b) => { let c = b; return [this.v, a, c]; })(a);
            this.rest = (a, ...b) => { this.v++; return [a, b]; };
            this.more = (a) => super.over(a);
            this.kept = (a) => [a, more];
        }
        method(a) { return [this?.v, a]; }
    }
    const it = new Below(4);
    let count = 0;
    return [
        it.none, it.one, it.two, it.within, it.rest, it.more, it.kept, it.method,
        () => { count++; }, (a) => { const b = a, c = b; return [c, count]; }, (a, b, c) => [c, b, a],
        function (a) { return [this?.v, a, arguments.length]; }, function (a, b) { const c = [a, b]; return c; },
        ({ p } = { p: 5 }, [q] = [6]) => [p, q], (a) => { try { return a.x; } catch { return "none"; } finally { count += 2; } },
        (a) => [...(function* (b) { const c = yield b; yield c ?? count; })(a)],
    ];
}
function show(program) {
    const seen = new Set();
    const plain = (_, v) => {
        if (typeof v === "object" && v) { if (seen.has(v)) return "#"; seen.add(v); }
        return v === undefined ? "undefined" : Object.is(v, -0) ? "-0" : v !== v ? "NaN" : v;
    };
    let given;
    try { given = program(); } catch (e) { given = e.constructor.name; }
    console.log(JSON.stringify(given, plain));
}
`;
const dir = mkdtempSync(join(tmpdir(), "shapes-"));
try {
    const file = join(dir, "programs.js");
    writeFileSync(file, show + programs.join("\n"));
    const [wanted, got] = ["node", bless].map((it) => {
        const run = spawnSync(it, [file], { encoding: "utf8", maxBuffer: 1 << 30 });
        if (run.status !== 0) throw new Error(`${it} ended with ${run.status}: ${run.stderr.slice(0, 500)}`);
        return run.stdout.split("\n");
    });
    const wrong = programs.keys().filter((at) => wanted[at] !== got[at]).toArray().sort((a, b) => programs[a].length - programs[b].length);
    for (const at of wrong.slice(0, 3)) console.log(`seed ${Number(start) + at}\n${programs[at]}\nNode:  ${wanted[at]}\nBless: ${got[at]}\n`);
    console.log(`shapes: ${COUNT - wrong.length} of ${COUNT} programs agree`);
    process.exitCode = wrong.length ? 1 : 0;
} finally {
    rmSync(dir, { recursive: true });
}
