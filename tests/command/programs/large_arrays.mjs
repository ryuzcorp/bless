// `new Array(n)` may be filled, elements may be added by index, and what `Array.prototype` has under an index is asked.
const big = new Array(3e6).fill(1); console.log(big.length, big.map((x) => x + 1).at(-1), new Array(3e6).slice(5).length, 5 in new Array(1e5));
const list = []; for (let i = 0; i < 1e5; i++) list[i] = { i }; list[list.length] = "end"; console.log(list.length, list[99999].i, list.at(-1), Object.keys(list).length);
const sealed = Object.preventExtensions([1]); try { sealed[1] = 2; } catch (e) { console.log(e.name); }
const seen = []; Object.defineProperty(Array.prototype, 2, { set(v) { seen.push(["set", v]); }, get() { return "proto"; }, configurable: true });
const add = (a, i, v) => { a[i] = v; return a; }; const some = add(add([], 0, "a"), 1, "b"); add(some, 2, "c"); console.log(some.length, some[2], seen); delete Array.prototype[2]; console.log(add(some, 2, "c"));
Object.defineProperty(Object.prototype, 3, { value: "fixed", configurable: true }); try { add(some, 3, "d"); console.log("added"); } catch (e) { console.log(e.name); } delete Object.prototype[3]; console.log(add(some, 3, "d").length);
class List extends Array { set 0(v) { seen.push(v); } } const own = new List(); own[0] = 1; console.log(own.length, seen.length); Array.prototype[1] = "x"; console.log(add([0], 1, 5)); Array.prototype.length = 0;
let deep = []; for (let i = 0; i < 900; i++) deep = i % 2 ? { deep } : [deep]; const text = JSON.stringify(deep); console.log(text.length, JSON.stringify(JSON.parse(text)) === text);
