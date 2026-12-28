// An array that contains itself has a text.
const a = [1, , "x"]; a.push(a, [a, 2]);
console.log(String(a), a.join("-"), a.toLocaleString(), [[a], [a]] + "");
const b = [{ toString() { throw new Error("no"); } }];
try { String(b); } catch (e) { console.log(e.message); }
b[0] = 5;
console.log(String(b), `${[b, b]}`);
