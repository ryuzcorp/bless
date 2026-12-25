// What the language has besides its core: stacks of `using`, old accessors and methods, shared buffers and Atomics.
const t = (name, run) => { try { console.log(name, run()); } catch (e) { console.log(name, "threw", e.name, e.message); } };

t('sup',()=>{const e=new SuppressedError(1,2,'m');return [e.name,e.message,e.error,e.suppressed,e instanceof Error,Object.keys(e),SuppressedError.length,Object.getPrototypeOf(SuppressedError)===Error,SuppressedError(3).error]});
t('stack',()=>{const log=[];const s=new DisposableStack();s.use({[Symbol.dispose](){log.push('u')}});s.adopt(5,(v)=>log.push(v));s.defer(()=>log.push('d'));const m=s.move();log.push(s.disposed);m.dispose();log.push(m.disposed);m[Symbol.dispose]();return log});
t('stack errs',()=>{const s=new DisposableStack();s.defer(()=>{throw 1});s.defer(()=>{throw 2});s.defer(()=>{throw 3});try{s.dispose()}catch(e){return [e.name,e.error,e.suppressed.error,e.suppressed.suppressed]}});
t('stack bad',()=>new DisposableStack().use(1)); t('stack bad2',()=>new DisposableStack().use({})); t('stack bad4',()=>{const s=new DisposableStack();s.dispose();s.defer(()=>1)});
t('sub',()=>{class A extends DisposableStack{x=1}; const a=new A(); return [a instanceof A,a.x,a.disposed,String(a)]});
t('get',()=>{const o={};o.__defineGetter__('a',()=>1);o.__defineSetter__('a',()=>{});return [o.a,typeof o.__lookupGetter__('a'),typeof o.__lookupSetter__('a'),o.__lookupGetter__('b')]});
t('iter',()=>{const o=Object.create(Iterator.prototype);o[Symbol.toStringTag]='x';o.constructor=3;return [Object.keys(o),String(o),Iterator.prototype.constructor===Iterator]});

t('html',()=>['a'.bold(),'a"'.link('b"c'),'x'.fontcolor(1),''.anchor.length]);
t('year',()=>{const d=new Date(2020,1,2);const a=[d.getYear(),d.setYear(99),d.getFullYear(),d.setYear(NaN),d.getYear(),d.setYear(2001)];return a.concat(Date.prototype.toGMTString===Date.prototype.toUTCString)});
t('unscopables',()=>[Object.keys(Array.prototype[Symbol.unscopables]).length,Object.getPrototypeOf(Array.prototype[Symbol.unscopables])]);
t('atob ok',()=>atob(' YW Jj'));
t('sab',()=>{const b=new SharedArrayBuffer(4,{maxByteLength:8});b.grow(6);return [b.byteLength,b.growable,b.maxByteLength,String(b),b.slice(1,3).byteLength,b instanceof ArrayBuffer,b instanceof SharedArrayBuffer]});
t('sab shrink',()=>new SharedArrayBuffer(4,{maxByteLength:8}).grow(2))
t('atomics',()=>{const a=new Int16Array([5,32767]);const r=[Atomics.add(a,0,3),Atomics.sub(a,0,1),Atomics.and(a,0,6),Atomics.or(a,0,1),Atomics.xor(a,0,2),Atomics.exchange(a,0,9),Atomics.compareExchange(a,0,9,70000),Atomics.load(a,0),Atomics.store(a,0,-0),Atomics.add(a,1,1),a[1],Atomics.store(a,0,3.7),a[0]];return r});
t('big',()=>{const a=new BigInt64Array(2);return [Atomics.add(a,0,-5n),Atomics.sub(a,0,2n),a[0],Atomics.compareExchange(a,0,-7n,3n),a[0],Atomics.store(a,1,2n**64n)]});
t('at idx',()=>Atomics.load(new Uint8Array(1),1))
t('wait',()=>[Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,1,5),Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5),Atomics.notify(new Int32Array(new SharedArrayBuffer(4)),0,1)]);

t('free',()=>[1,2,3,4,8].map(Atomics.isLockFree)); t('tag',()=>String(Atomics)+Object.keys(Atomics));
queueMicrotask(()=>console.log('micro'))
{const log=[];const s=new AsyncDisposableStack();s.use(null);s.use({[Symbol.asyncDispose]:async()=>{await 1;log.push('a')}});s.use({[Symbol.dispose](){log.push('s');return 1}});s.defer(async()=>{throw 7});s.defer(()=>{throw 8});
const p=s.disposeAsync();console.log(s.disposed);try{await p}catch(e){console.log(log,e.name,e.error,e.suppressed)}
await s.disposeAsync(); console.log(await AsyncDisposableStack.prototype.disposeAsync.call({}).catch(e=>e.name));}
{ using x={[Symbol.dispose](){console.log('disposed')}}; await using y={async [Symbol.asyncDispose](){console.log('async disposed')}}; }

// A function is an object like any other when it becomes a string.
const own = () => 1, primitive = Object.assign(() => 2, { [Symbol.toPrimitive]: (hint) => hint });
console.log(`${own}`, [`${Object.assign(own, { toString: () => "own" })}`, own + "", String(own)], [`${primitive}`, +primitive, primitive + "", String(primitive)]);
try { console.log(`${Object.setPrototypeOf(() => 3, null)}`); } catch (e) { console.log(e.name); }
