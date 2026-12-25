import util from "util"; class Foo { a=1; #b=2; get c(){return 1} } const circ={x:1}; circ.self=circ;
console.log([1,[2,[3,[4,[5]]]]], new Map([["a",{b:1}]]), new Set([1,"x"]), new Foo(), circ, Promise.resolve(3), new Proxy({a:1},{}), function foo(){}, class A extends Foo{}, Symbol("x"), 10n, -0, null, undefined, [,,1], new Date(0), /x/g, new Error("m").message, Buffer.from("hi"), new Uint8Array(3), new ArrayBuffer(4));
console.log({ s: 1, [Symbol("s")]: 5 }, [Symbol("t")]);
