// The functions of a module in the stack of a trap, by the names in its `name` section.
const section = (id, body) => [id, body.length, ...body];
const text = (s) => [s.length, ...Buffer.from(s)];
const moduleOf = (names, ...body) => new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, ...section(1, [1, 0x60, 0, 0]), ...section(3, [2, 0, 0]), ...section(5, [1, 0, 1]),
  ...section(7, [1, ...text("go"), 0, 1]), ...section(10, [2, body.length + 2, 0, ...body, 11, 4, 0, 0x10, 0, 11]),
  ...(names.length ? section(0, [...text("name"), 1, 3 + names.join("").length + names.length, names.length, ...names.flatMap((n, i) => [i, ...text(n)])]) : []),
]);
const trap = (names, ...body) => {
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(moduleOf(names, ...body)));
  try { exports.go(); } catch (error) {
    const lines = error.stack.split("\n");
    console.log(lines[0], lines.slice(1, 3).map((line) => line.replace(/wasm:\/\/wasm[^:]*/, "FILE").replace(/(?<=\]):0x\w+/, "").trim()));
  }
};
trap(["inner", "app.outer"], 0);
trap(["inner", "app.outer"], 0x41, 0x7f, 0x28, 2, 0, 0x1a);
trap([], 0);
