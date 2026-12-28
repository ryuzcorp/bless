// Conditions of `&&`, `||` and `!`, which jump from each of their sides, with every pair of values.
const outs = [];
const f = {
  a: (x, y) => { if (!(x === 1 || y)) return "no"; return "yes"; },
  b: (x, y) => { if (!(x && y === 2)) return "no"; return "yes"; },
  c: (x, y) => { if (!!(x || y)) return "yes"; return "no"; },
  d: (x, y) => (x || y) && !(x && y) ? "xor" : "same",
  e: (x, y) => { let n = 0; while (!(n > 3 || x === y && n > 1)) n++; return n; },
  g: (x, y) => { for (let i = 0; !(i === 5) && (x || i < 3); i++) if (i === y || i === 4) return i; return -1; },
  h: (x, y) => !(x ?? y) ? 1 : 2,
  i: (x, y) => { if (!(x && (y === 1 || y === 2)) || !(y || x)) return "A"; return "B"; },
  j: (x, y) => { if ((x === 1 && y === 1) || (x === 2 && !(y === 2 || y === 3))) return "A"; else return "B"; },
  k: (x, y) => { const o = { k: x, m: { n: y } }; if (o.k === 1 || o.m.n === 2 && !(o.k !== 3)) return 1; return 0; },
  l: (x, y) => { switch (x) { case 1: return "1"; case 2: case 3: if (!(y || x === 3)) return "23"; default: return "d"; case undefined: return "u"; } },
};
const vals = [0, 1, 2, 3, 4, "", "1", "x", null, undefined, NaN, true, false, 1.5, -1, {}];
for (const [n, fn] of Object.entries(f)) { let s = ""; for (const x of vals) for (const y of vals) s += fn(x, y); outs.push(n + " " + s.replace(/(.)\1{7,}/g, (run, one) => `${one}*${run.length}`)); }
console.log(outs.join("\n"));
