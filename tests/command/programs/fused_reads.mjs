// Reads that the compiler turns into one instruction, with values around them that must stay where they are.
const rows = [[1, 2], ["a", "b"], new Uint8Array([7, 8]), "xy", { 0: "o", 1: "p" }];
for (let i = 0; i < rows.length; i++) {
    const same = [0, rows[i][1], [rows[i][0], i], `${rows[i][0]}${rows[i][1]}`, rows[i][0] === rows[i][0]];
    console.log(JSON.stringify([rows[i][0], same, Math.max(5, rows[i][0], 6), { a: rows[i][0], b: i }]));
}
const calls = [[(a, b) => a + b, 3]];
const at = 0;
console.log(calls[at][0](calls[at][1], calls[at][0](1, calls[at][1])), calls?.[at][1], [calls[at]?.[1], calls[at][5]]);
for (const v of [0, -0, 1, "0", "1", "", null, undefined, NaN, true, 0n, [], 65536]) {
    const got = [];
    if (v === 0) got.push("s0"); if (v == 0) got.push("l0"); if (v !== 1) got.push("n1"); if (v != 1) got.push("m1");
    if (0 === v) got.push("r0"); if (v === 65536) got.push("big"); got.push(v === 1 ? "one" : "other", v == null);
    console.log(got.join(" "));
}
