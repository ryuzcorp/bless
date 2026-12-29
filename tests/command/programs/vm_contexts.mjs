import vm from "node:vm";
const { log } = console;
const st = (name, run) => { try { log(name, run()); } catch (e) { log(name, e.name, e.code ?? "", e.message); } };

st("value", () => vm.runInNewContext("a + b", { a: 1, b: 2 }));
st("nothing around it", () => vm.runInNewContext("[typeof process, typeof require, typeof Buffer, typeof Array, typeof Math.max].join()"));
st("no such name", () => vm.runInNewContext("process.exit()"));
st("no such function", () => vm.runInNewContext("nowhere(1)"));
{
    const box = vm.createContext({ n: 1, say: (x) => `said ${x}` });
    log(vm.isContext(box), vm.isContext({}));
    st("names become properties", () => vm.runInContext("var v = n + 1; function twice(x) { return x * 2 + (typeof v === 'number' ? v : 0); } made = twice(v); n = 9; say(made)", box));
    log(Object.keys(box).sort(), box.v, box.made, box.n, box.twice(1), typeof globalThis.v, typeof globalThis.made, typeof globalThis.twice);
    st("they stay", () => vm.runInContext("v++; twice(v)", box));
    st("this", () => vm.runInContext("this.t = 1; globalThis.g = t + 1; delete n; [typeof n, g, typeof this.say]", box));
    st("functions keep their context", () => { box.count = 0; const f = vm.runInContext("() => ++count", box); f(); f(); return box.count; });
    st("strict", () => vm.runInContext("'use strict'; undeclared = 1", box));
    st("this of functions", () => vm.runInContext("(function () { return this.g = 7, this })().g + g", box));
    st("inner names", () => vm.runInContext("(() => { let n = 5; { const v = 1; n += v; } for (const g of [1, 2]) n += g; return n; })()", box));
    st("a getter", () => vm.runInContext("x + x", vm.createContext({ get x() { return 4; } })));
    st("catch", () => vm.runInContext("(() => { try { nowhere } catch (e) { return e.name + typeof nowhere } })()", box));
}
{
    const script = new vm.Script("globalThis.runs = (globalThis.runs || 0) + step", { filename: "count.js" });
    const [a, b] = [{ step: 1 }, vm.createContext({ step: 10 })];
    log(script.runInNewContext(a), script.runInContext(b), script.runInContext(b), a, b);
    log(vm.createScript("1 + 1").runInNewContext());
}
// As Next.js reads its manifests.
{
    const context = { process: { env: { DEPLOY: "x" } } };
    vm.runInNewContext('globalThis.__MANIFEST=(globalThis.__MANIFEST||{});globalThis.__MANIFEST["/page"]={"modules":{},"id":process.env.DEPLOY};', context);
    log(context.__MANIFEST);
}
st("no context", () => vm.runInContext("1", {}));
st("no object", () => vm.createContext(1));
st("an array", () => vm.isContext(vm.createContext([])));
try { vm.runInNewContext("1 +"); } catch (e) { log("wrong text", e.name); }
{
    const parsingContext = vm.createContext({ shared: 1 });
    const f = vm.compileFunction("shared += by; return [typeof process, typeof own, shared, typeof this]", ["by"], { parsingContext, filename: "f.js" });
    log(f(2), f.call(1, 3), parsingContext, f.length);
    st("no context to parse in", () => vm.compileFunction("1", [], { parsingContext: {} }));
}
