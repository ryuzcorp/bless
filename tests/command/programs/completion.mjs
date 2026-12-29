import vm from "node:vm";

// The completion value of scripts, direct and indirect eval, and vm contexts:
// every source runs five ways and answers the same.
const cases = [
  "1",
  ";",
  "2;;",
  "var cv1 = 1",
  "3; var cv2 = 2",
  "let cv3 = 3",
  "4; let cv4 = 4",
  "const cv5 = 5",
  "function cvf() {}",
  "6; function cvg() {}",
  "class CvC {}",
  "7; class CvD {}",
  "{ 8; var cv6 }",
  "if (1) 9; else 10",
  "if (0) 9; else 10",
  "11; if (0) 12",
  "13; if (0) 12; else 14",
  "if (1) { 15; }",
  "for (const cva of [1, 2]) cva",
  "for (let cvi = 0; cvi < 3; cvi++) cvi",
  "16; for (let cvj = 0; cvj < 3; cvj++) cvj",
  "17; while (0) { 18; }",
  "19; do { 20; break; } while (false)",
  "do { 21; } while (false)",
  "for (const cvk in { p: 1 }) cvk",
  "switch (1) { case 1: 22 }",
  "23; switch (2) { case 1: 24 }",
  "switch (3) { case 3: 25; case 4: 26 }",
  "switch (4) { default: 27 }",
  "try { 28 } catch (cve1) { 29 }",
  "try { throw 30 } catch (cve2) { 31 }",
  "32; try { 33 } catch (cve3) { 34 }",
  "35; try { throw 36 } catch (cve4) { }",
  "try { 37 } finally { 38 }",
  "39; try { 40 } finally { 41 }",
  "try { throw 42 } catch (cve5) { 43 } finally { 44 }",
  "cvlbl1: { 45; break cvlbl1; 46 }",
  "cvlbl2: { break cvlbl2; }",
  "cvlbl3: { 47; try { 48; break cvlbl3 } finally { 49 } }",
  "cvlbl4: { try { 50 } finally { break cvlbl4 } }",
  "with ({ cvw: 51 }) cvw",
  "52; with ({ cvx: 53 }) { cvx; }",
  "{ using cvu1 = null; }",
  "54; { using cvu2 = null; }",
  "{ using cvu3 = null; 55; }",
  "function* cvg1() { yield 56 }; cvg1().next().value",
  "async function cva1() { return 57 }; cva1()",
  "class CvS { static { globalThis.cvsDone = true } }",
  "typeof globalThis.cvsDone",
  "58; class CvT { static y = 59 }; CvT.y",
  "eval('60')",
  "(0, eval)('61')",
  "try { 62 } finally { try { 63 } finally { 64 } }",
  "do { try { 65 } finally { try { 66 } finally { 67 } } } while (false)",
  "try { 68 } finally { for (const cva of [1, 2]) { try { cva } finally { 69 } } }",
  "cvlbl5: { try { 70 } finally { try { 71 } finally { break cvlbl5 } } }",
  "cvlbl6: for (let cvk = 0; cvk < 1; cvk++) { try { 72 } finally { try { 73 } finally { continue cvlbl6 } } }",
  "cvlbl8: { try { 76 } finally { for (const cvb of [1]) { try { 77 } finally { break cvlbl8 } } } }",
];

const show = (v) => `${typeof v} ${String(v)}`;
const box = vm.createContext({});
const ways = {
  direct: (s) => eval(s),
  indirect: (s) => (0, eval)(s),
  thisContext: (s) => vm.runInThisContext(s),
  context: (s) => vm.runInContext(s, box),
  script: (s) => new vm.Script(s).runInNewContext(),
};
for (const src of cases) {
  const out = [];
  for (const name of Object.keys(ways)) {
    try {
      out.push(show(ways[name](src)));
    } catch (e) {
      out.push(`${e.constructor.name}`);
    }
  }
  console.log(JSON.stringify(src), "=>", out.join(" | "));
}
console.log("cvsDone:", globalThis.cvsDone);
