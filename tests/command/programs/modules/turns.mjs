// CommonJS runs in the order that it is imported in, even if what it exports is said in another file.
import "./sub/first.cjs";
import { third } from "./sub/second.cjs";
console.log(third);
