// A program that starts `node` gets the runtime that it runs on.
import { execFileSync } from "node:child_process";
const told: string = execFileSync("node", ["-p", "typeof process.versions.bless"]).toString().trim();
console.log(told === typeof (process.versions as Record<string, string>).bless);
