// What Nub adds to a Node: types, names without an ending, `paths`, and names of newer versions.
import { helper, type T } from "./lib/util";
import { deep } from "@lib/deep.js";
const t: T = { n: helper(2) };
console.log(t, deep satisfies string, process.versions.nub, process.argv.slice(2), process.env.ASKED);
console.log(Temporal.PlainDate.from("2024-02-29").add({ years: 1 }).toString(), typeof URLPattern, typeof navigator.locks);
