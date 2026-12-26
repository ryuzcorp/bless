// What an object is called is what `name` of its constructor says.
class A {} Object.defineProperty(A, "name", { value: "Renamed" }); class B { static name = "Stat"; } class C { static name() {} } const D = class {}; function F() {} Object.defineProperty(F, "name", { get() { return "got"; } });
console.log(new A(), new B(), new C(), new D(), new F()); class E extends A { static name = ""; } console.log(new E(), [Object.create(null)], Object.create({ constructor: { name: 5 } }), A, B);
