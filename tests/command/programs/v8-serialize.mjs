// The bytes of `node:v8`: every line is what Node prints for the same value.
import {
  serialize, deserialize, Serializer, Deserializer, DefaultSerializer, DefaultDeserializer,
  getHeapStatistics, getHeapSpaceStatistics, cachedDataVersionTag, setFlagsFromString,
} from "node:v8";
import { Buffer } from "node:buffer";

const hex = (value) => Buffer.from(serialize(value)).toString("hex");
console.log(hex(undefined));
console.log(hex(null));
console.log(hex(true));
console.log(hex(false));
console.log(hex(0));
console.log(hex(1));
console.log(hex(-1));
console.log(hex(1.5));
console.log(hex(NaN));
console.log(hex(-0));
console.log(hex(2147483647));
console.log(hex(2147483648));
console.log(hex(""));
console.log(hex("hi"));
console.log(hex("é"));
console.log(hex("€"));
console.log(hex("aé€😀b"));
console.log(hex("x".repeat(200)).slice(0, 32));
console.log(hex(1n));
console.log(hex(-256n));
console.log(hex(123456789012345678901234567890n));
console.log(hex(new Date(0)));
console.log(hex(new Date(1730000000000)));
console.log(hex(/abc/gi));
console.log(hex(/x/dgimsuy));
console.log(hex(new Map([["a", 1]])));
console.log(hex(new Set([1, 2])));
console.log(hex(new Set([undefined, null, true])));
console.log(hex([]));
console.log(hex([1, 2, 3]));
console.log(hex({ a: 1 }));
console.log(hex({ 1: "a", 10: "x" }));
console.log(hex(new Uint8Array([1, 2, 3])));
console.log(hex(Buffer.from([4, 5])));
console.log(hex(new Uint8Array([1, 2, 3]).buffer));
console.log(hex(new DataView(new Uint8Array([9, 8]).buffer)));
console.log(hex(new Int16Array([-2])));
console.log(hex(new Float64Array([0.5])));
console.log(hex(new BigInt64Array([5n])));
console.log(hex(new Float32Array([0.5])));
console.log(hex(Object(5)));
console.log(hex(Object("s")));
console.log(hex(Object(true)));
console.log(hex(Object(1n)));
console.log(hex([1, , 3]));
const sparse = new Array(5);
sparse[2] = "x";
console.log(hex(sparse));
const cycle = {};
cycle.self = cycle;
console.log(hex(cycle));
const key = { k: 1 };
const shared = new Map();
shared.set(key, key);
console.log(hex(shared));
console.log(hex({ get x() { return 1; } }));
const writer = new Serializer();
writer.writeHeader();
writer.writeValue({ a: 1 });
console.log(Buffer.from(writer.releaseBuffer()).toString("hex"));
console.log(writer instanceof DefaultSerializer, new DefaultSerializer() instanceof Serializer);
const numbers = new Serializer();
numbers.writeHeader();
numbers.writeUint32(300);
numbers.writeDouble(0.5);
numbers.writeUint64(0, 1);
const back = new Deserializer(numbers.releaseBuffer());
console.log(back.readHeader(), back.readUint32(), back.readDouble(), back.readUint64().join(","));
console.log(back.getWireFormatVersion(), new DefaultDeserializer(new Uint8Array(0)) instanceof Deserializer);
const errors = deserialize(serialize(new TypeError("t", { cause: 7 })));
console.log(errors.constructor.name, errors.message, errors.cause, typeof errors.stack);
const plain = deserialize(serialize(new Error()));
console.log(plain.constructor.name, JSON.stringify(plain.message), typeof plain.stack, Object.keys(plain).length);
const nested = deserialize(serialize(new Map([[{ a: 1 }, [2]]])));
console.log(nested instanceof Map, JSON.stringify([...nested.keys()]), JSON.stringify([...nested.values()]));
const fail = (run) => {
  try {
    run();
  } catch (error) {
    console.log(error.constructor.name, error.message);
  }
};
fail(() => serialize(Symbol("s")));
fail(() => serialize(() => {}));
fail(() => serialize(new WeakMap()));
fail(() => deserialize(Buffer.from([1, 2, 3])));
console.log(typeof cachedDataVersionTag(), Object.keys(getHeapStatistics()).length, getHeapSpaceStatistics().length, setFlagsFromString("--trace-gc"));
