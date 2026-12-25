// `WebAssembly` as programs see it.
const t=(n,f)=>{try{console.log(n,f())}catch(e){console.log(n,'threw',e.name,'|',e.message)}};
const b=new Uint8Array([0,97,115,109,1,0,0,0,1,7,1,96,2,127,127,1,127,3,2,1,0,5,3,1,0,1,7,13,2,3,97,100,100,0,0,3,109,101,109,2,0,10,9,1,7,0,32,0,32,1,106,11]);
const m=new WebAssembly.Module(b);
t('info',()=>[WebAssembly.Module.exports(m),WebAssembly.Module.imports(m),WebAssembly.Module.customSections(m,'x'),String(m)]);
const i=new WebAssembly.Instance(m);
t('run',()=>[i.exports.add(2,3),i.exports.mem.buffer.byteLength,i.exports===i.exports,Object.isFrozen(i.exports),i instanceof WebAssembly.Instance,i.exports.mem instanceof WebAssembly.Memory,i.exports.mem.grow(1)]);
t('bad arg',()=>new WebAssembly.Module(1)); t('no new',()=>WebAssembly.Module(b));t('no new i',()=>WebAssembly.Instance(m));
t('mem',()=>new WebAssembly.Memory({initial:1,maximum:2}).grow(5)); t('mem bad',()=>new WebAssembly.Memory()); t('mem max',()=>new WebAssembly.Memory({initial:3,maximum:2}));
t('table',()=>{const t=new WebAssembly.Table({element:'anyfunc',initial:2,maximum:4});t.set(0,i.exports.add);return [t.length,t.get(0)(1,2),t.get(1),t.grow(1),t.length,t.get(0)===i.exports.add]});
t('table ext',()=>{const t=new WebAssembly.Table({element:'externref',initial:1},{a:1});return t.get(0)}); t('table bad',()=>new WebAssembly.Table({element:'x',initial:1}));
t('global',()=>{const g=new WebAssembly.Global({value:'i64',mutable:true},5n);g.value=7n;return [g.value,g.valueOf(),String(g)]}); t('global const',()=>{new WebAssembly.Global({value:'i32'},1).value=2});
t('errs',()=>{const e=new WebAssembly.RuntimeError('x',{cause:1});return [e.name,e.message,e.cause,e instanceof Error,String(WebAssembly.LinkError('q')),Object.getPrototypeOf(WebAssembly.LinkError)===Error]});
t('validate',()=>[WebAssembly.validate(b),WebAssembly.validate(new Uint8Array(4))]);
t('keys',()=>[String(WebAssembly),Object.keys(WebAssembly).includes('compile'),Object.keys(WebAssembly).includes('Module')]);
class Mine extends WebAssembly.Memory{x=1}; t('sub',()=>{const m=new Mine({initial:1});return [m instanceof Mine,m.x,m.buffer.byteLength]});
const r=await WebAssembly.instantiate(b); console.log(Object.keys(r),r.instance.exports.add(1,1)); console.log((await WebAssembly.instantiate(m)).exports.add(3,1)); console.log(String(await WebAssembly.compile(b)));
for (const p of [WebAssembly.compile(1),WebAssembly.instantiate(2)]) await p.then(console.log,(e)=>console.log(e.name,e.message));
t('clone',()=>structuredClone(i)); t('exports of other',()=>Object.getOwnPropertyDescriptor(WebAssembly.Instance.prototype,'exports').get.call({}));
