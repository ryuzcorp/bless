// Without an end, through what the engine does by itself. It must be an error, not the end of the process.
const nested = (depth, x) => { for (let i = 0; i < depth; i++) x = [x]; return x; };
const kinds = {
  getter: () => { const o={get a(){return o.a}}; o.a },
  setter: () => { const o={set a(v){o.a=v}}; o.a=1 },
  map: () => { const f=()=>{return [1].map(f)}; f() },
  toString: () => { const a={toString(){return ""+a}}; ""+a },
  proxy: () => { const p=new Proxy({}, {get(t,k,r){return r[k]}}); p.x },
  reflect: () => { const p=new Proxy(function(){}, {apply(t,h,a){return Reflect.apply(p,h,a)}}); p() },
  construct: () => { class A{constructor(){Reflect.construct(A,[])}} new A() },
  superc: () => { class B{constructor(){new C()}} class C extends B{constructor(){super()}} new C() },
  replace: () => { const f=()=>{return "a".replace(/a/,f)}; f() },
  sort: () => { const f=()=>{[1,2].sort(f);return 0}; f() },
  json: () => { const o={toJSON(){return JSON.stringify(o)}}; JSON.stringify(o) },
  iter: () => { const o={[Symbol.iterator]:function*(){yield* [...o]}}; [...o] },
  gen: () => { function* g(){yield* g()} g().next() },
  compile: () => { globalThis.zz=()=>{new Function("zz()")()}; zz() },
  evaled: () => { globalThis.zz=()=>{(0,eval)("zz()")}; zz() },
  instance: () => { class A{static [Symbol.hasInstance](){return 1 instanceof A}} 1 instanceof A },
  define: () => { const p=new Proxy({}, {defineProperty(){p.x=1;return true},set(t,k,v,r){return Reflect.set(t,k,v,r)}}); p.x=1 },
  ctorproxy: () => { const p=new Proxy(class{}, {construct(){return new p()}}); new p() },
  bound: () => { let g; const f=function(){g()}; g=f.bind(1).bind(2); g() },
  species: () => { class A extends Array{static get [Symbol.species](){new A(1).map(x=>x);return Array}} new A(1).map(x=>x) },
  dispose: () => { const f=()=>{Array.from({length:1},f)}; f() },
  inspect: () => { const u=require("util"); const o={[u.inspect.custom](){return u.inspect(o)}}; u.inspect(o) },
  nestedToJson: () => { const f = () => JSON.stringify(nested(200, { toJSON: f })); f(); },
  nestedReviver: () => { const f = () => JSON.parse("[".repeat(900) + "]".repeat(900), f); f(); },
  nestedJoin: () => { const f = () => String(nested(200, { toString: f })); f(); },
};
for (const [name, run] of Object.entries(kinds)) try { run(); console.log(name, "ended"); } catch (e) { console.log(name, e.name); }
const depth = (n) => n === 0 ? 0 : [n].map(() => depth(n - 1))[0];
console.log(depth(150));
