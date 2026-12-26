// Only `toLocaleString` groups digits.
const numbers = new Float64Array([1234.5, 1e6, NaN]);
console.log(String(numbers), numbers.join(" "), `${new Uint16Array([5000])}`, new BigInt64Array([12345n]).toString(), numbers.toLocaleString("en-US"), new Uint8Array(0).toString() === "");
console.log(Uint8Array.prototype.toString === Array.prototype.toString, Object.hasOwn(Object.getPrototypeOf(Uint8Array.prototype), "toLocaleString"), Buffer.from("text").toString());
