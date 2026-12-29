// Buffers that come after memories which are gone can be transferred, those of memories never.
const kept = new WebAssembly.Memory({ initial: 1 });
let failed = 0;
for (let round = 0; round < 4; round++) {
  for (let i = 0; i < 300; i++) new WebAssembly.Memory({ initial: 0 });
  const buffers = Array.from({ length: 20000 }, () => new ArrayBuffer(8));
  for (const buffer of buffers) try { buffer.transfer(); } catch { failed++; }
}
console.log(failed);
try { kept.buffer.transfer(); } catch (error) { console.log(error.name); }
