// A string may be as long as in V8, and one that would be longer is refused and never cut.
const long = "a".repeat(3e7); let grown = "abcdefgh"; for (let i = 0; i < 22; i++) grown += grown;
console.log(long.length, grown.length, grown.endsWith("fgh"), "x".padStart(2e7).length, Array(2e6).join("aaaaaaaaaa").length, JSON.stringify("a".repeat(17e6)).length, "é".repeat(2e7).length);
const bytes = Buffer.alloc(3e7, "é"); console.log(bytes.toString("latin1").length, bytes.toString().length, bytes.toString("hex").length, JSON.parse(`["${long}"]`)[0].length, structuredClone([long])[0].length, new TextDecoder().decode(bytes).length);
for (const make of [() => "a".repeat(2 ** 29), () => "a".padEnd(2 ** 30), () => { let s = "abcdefgh"; for (let i = 0; i < 27; i++) s += s; }, () => Buffer.alloc(2 ** 29).toString(), () => Buffer.alloc(2 ** 28).toString("hex"), () => process.getBuiltinModule("crypto").randomBytes(2 ** 31)])
  try { make(); console.log("made"); } catch (e) { console.log(e.name, e.code, e.message); }
