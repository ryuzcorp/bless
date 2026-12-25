import { basename } from "node:path";
export const name = basename(import.meta.url);
console.log(name, typeof require);
