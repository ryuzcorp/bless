// A label belongs to its loop, whatever loops are in functions in the head of it.
const spin = (n) => { let i = 0; for (;;) { if (++i > n) return i; } };
const runs = {
  "for": () => { let n = 0; e: for (let i = (() => { for (;;) return 0; })(); ; i++) { for (;;) { n++; if (n > 3) break e; continue e; } } return n; },
  "for, counted": () => { let n = 0; e: for (let i = ((x) => { while (x) x--; return x; })(3); i < 5; i++) { for (const j of [1, 2]) { n += j; if (i > 2) break e; continue e; } } return n; },
  "for, a limit": () => { let n = 0; const o = { get end() { return spin(4); } }; e: for (let i = 0; i < o.end; i++) { for (;;) { n++; if (i == 3) break e; continue e; } } return n; },
  "for of": () => { let n = 0; e: for (const x of (() => { const l = []; for (let i = 0; i < 4; i++) l.push(i); return l; })()) { for (;;) { n += x; if (x == 2) break e; continue e; } } return n; },
  "for in": () => { let n = ""; e: for (const x in (() => { const l = {}; do { l.a = 1; l.b = 2; } while (0); return l; })()) { for (;;) { n += x; continue e; } } return n; },
  "while": () => { let n = 0; e: while ((() => { for (;;) return true; })()) { for (;;) { if (n++ > 3) break e; continue e; } } return n; },
  "do": () => { let n = 0; e: do { for (;;) { if (n++ > 3) break e; continue e; } } while ((() => { for (;;) return true; })()); return n; },
  "switch": () => { let n = 0; e: switch ((() => { for (;;) return 1; })()) { case (() => { while (1) return 1; })(): for (;;) { if (n++ > 3) break e; } n = -1; } return n; },
  "two labels": () => { let n = 0; a: b: for (const x of (function* () { for (;;) yield 1; })()) { for (;;) { if (n++ > 3) break a; continue b; } } return n; },
};
for (const [name, run] of Object.entries(runs)) console.log(name, run());
