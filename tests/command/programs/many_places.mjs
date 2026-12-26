// A program with more places that read and write properties than the caches have numbers for.
const filler = Array.from({ length: 70000 }, (_, at) => `o.x${at % 7};`).join("\n");
const run = new Function("o", `
  if (o.never) { ${filler} }
  let out = [];
  for (let i = 0; i < 3; i++) {
    const p = { a: i, b: "b" + i, get c() { return "c" + this.a; } };
    out.push(p.a, p.b, p.c, [i].join(","), "text".at(1), [3, 1].sort().length);
    p.b = "w" + i; p.d = i; out.push(p.b, p.d);
  }
  const fixed = Object.freeze({ a: 1, b: 2 });
  for (let i = 0; i < 3; i++) { const q = fixed; out.push(q.a, q.b); try { q.a = 9; } catch {} out.push(q.a); }
  return out.join(" ");`);
console.log(run({}));
