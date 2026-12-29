// `WebAssembly.Suspending` and `WebAssembly.promising` (JSPI), as programs see them.
const t = (n, f) => { try { console.log(n, f()); } catch (e) { console.log(n, 'threw', e.constructor.name, '|', e.name, '|', e.message); } };
const ta = async (n, f) => { try { console.log(n, await f()); } catch (e) { console.log(n, 'threw', e.constructor.name, '|', e.name, '|', e.message); } };
const I32 = 0x7f, I64 = 0x7e, F64 = 0x7c, ER = 0x6f;
const sec = (id, body) => [id, body.length, ...body];
const vec = n => n < 128 ? [n] : [0x80 | (n & 0x7f), n >> 7];
const str = s => [s.length, ...[...s].map(c => c.charCodeAt(0))];
const fb = (locals, code) => { const b = [...vec(locals.length / 2), ...locals, ...code, 0x0b]; return [...vec(b.length), ...b]; };
const mod = (types, imp, funcs, exps, code, extra = []) => [0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...sec(1, types), ...sec(2, imp), ...sec(3, funcs), ...extra, ...sec(7, exps), ...sec(10, code)];

// S: import env.susp []->[i32]; run calls it; run2 calls it twice and adds; get returns 42.
const S = new Uint8Array(mod(
  [...vec(2), 0x60, ...vec(0), ...vec(0), 0x60, ...vec(0), ...vec(1), I32],
  [...vec(1), ...str('env'), ...str('susp'), 0x00, 0x01],
  [...vec(3), 0x01, 0x01, 0x01],
  [...vec(3), ...str('run'), 0x00, 0x01, ...str('run2'), 0x00, 0x02, ...str('get'), 0x00, 0x03],
  [...vec(3), ...fb([], [0x10, 0x00]), ...fb([], [0x10, 0x00, 0x10, 0x00, 0x6a]), ...fb([], [0x41, 0x2a])]));

// T: + import env.susp2 [i32]->[i32]; take(x) calls it with x.
const T = new Uint8Array(mod(
  [...vec(4), 0x60, ...vec(0), ...vec(0), 0x60, ...vec(0), ...vec(1), I32, 0x60, ...vec(1), I32, ...vec(1), I32, 0x60, ...vec(1), I32, ...vec(1), I32],
  [...vec(2), ...str('env'), ...str('susp'), 0x00, 0x01, ...str('env'), ...str('susp2'), 0x00, 0x03],
  [...vec(2), 0x01, 0x02],
  [...vec(2), ...str('run'), 0x00, 0x02, ...str('take'), 0x00, 0x03],
  [...vec(2), ...fb([], [0x10, 0x00]), ...fb([], [0x20, 0x00, 0x10, 0x01])]));

// C: i64/f64/externref through a suspension.
const C = new Uint8Array(mod(
  [...vec(6), 0x60, ...vec(1), I64, ...vec(1), I64, 0x60, ...vec(1), F64, ...vec(1), F64, 0x60, ...vec(1), ER, ...vec(1), ER, 0x60, ...vec(0), ...vec(1), I64, 0x60, ...vec(0), ...vec(1), F64, 0x60, ...vec(0), ...vec(1), ER],
  [...vec(4), ...str('env'), ...str('g64'), 0x00, 0x00, ...str('env'), ...str('gfl'), 0x00, 0x01, ...str('env'), ...str('gref'), 0x00, 0x02, ...str('env'), ...str('tbl'), 0x01, ER, ...vec(0), ...vec(1)],
  [...vec(3), 0x03, 0x04, 0x05],
  [...vec(3), ...str('r64'), 0x00, 0x03, ...str('rfl'), 0x00, 0x04, ...str('rref'), 0x00, 0x05],
  [...vec(3), ...fb([], [0x42, 0x07, 0x10, 0x00]), ...fb([], [0x44, 0, 0, 0, 0, 0, 0, 0xf8, 0x3f, 0x10, 0x01]), ...fb([], [0x41, 0x00, 0x25, 0x00, 0x10, 0x02])]));
const Ctbl = () => { const tbl = new WebAssembly.Table({ element: 'externref', initial: 1 }); tbl.set(0, { tag: 'kept' }); return tbl; };

// Constructor shapes.
t('suspend-no-new', () => WebAssembly.Suspending(() => 1));
t('suspend-nonfn', () => new WebAssembly.Suspending(1));
t('suspend-ok', () => new WebAssembly.Suspending(() => 1) instanceof WebAssembly.Suspending);
t('suspend-tag', () => Object.prototype.toString.call(new WebAssembly.Suspending(() => {})));
t('suspend-str', () => String(new WebAssembly.Suspending(() => {})));
t('prom-nonfn', () => WebAssembly.promising(1));
t('prom-plain', () => WebAssembly.promising(() => 1));
t('susperr', () => { const e = new WebAssembly.SuspendError('x'); return [e.name, e.message, e instanceof Error, e instanceof WebAssembly.SuspendError]; });
t('susperr-no-new', () => [WebAssembly.SuspendError('q').name, WebAssembly.SuspendError('q').message]);
t('susp-clone', () => { try { structuredClone(new WebAssembly.Suspending(() => {})); return 'cloned'; } catch (e) { return e.name + '|' + e.message; } });
t('susp-typeof', () => typeof new WebAssembly.Suspending(() => {}));

const mS = new WebAssembly.Module(S);
const iS = new WebAssembly.Instance(mS, { env: { susp: () => 1 } });
t('prom-clone', () => { try { structuredClone(WebAssembly.promising(iS.exports.run)); return 'cloned'; } catch (e) { return e.name + '|' + e.message; } });
t('prom-wrap', () => { const w = WebAssembly.promising(iS.exports.run); return [w.name, w.length, typeof w, Object.getPrototypeOf(w) === Function.prototype]; });
t('prom-double', () => typeof WebAssembly.promising(WebAssembly.promising(iS.exports.run)));
t('prom-susp', () => WebAssembly.promising(new WebAssembly.Suspending(() => 1)));
t('suspend-outside', () => iS.exports.run());
t('table-wrap', () => { const w = WebAssembly.promising(iS.exports.run); const tb = new WebAssembly.Table({ element: 'anyfunc', initial: 1 }); tb.set(0, w); return typeof tb.get(0); });

// Basic suspension: plain value, promise, async, thenable; order against await.
await ta('plain', async () => {
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(x => 5) } });
  const order = [];
  order.push('sync');
  const p = WebAssembly.promising(inst.exports.run)();
  p.then(v => order.push('then:' + v), e => order.push('then-err:' + e.name));
  order.push('after-call');
  let settled = false;
  WebAssembly.promising(inst.exports.run)().then(() => { settled = true; });
  order.push('settled-now:' + settled);
  const v = await p;
  order.push('after-await:' + v);
  return order.join();
});
await ta('promise-thenable', async () => {
  const mk = fn => new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(fn) } });
  return [await WebAssembly.promising(mk(() => Promise.resolve(6)).exports.run)(),
    await WebAssembly.promising(mk(async () => 7).exports.run)(),
    await WebAssembly.promising(mk(() => ({ then(res) { res(8); } })).exports.run)()];
});
await ta('nested-suspensions', async () => {
  let n = 0;
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => ++n) } });
  return [await WebAssembly.promising(inst.exports.run2)(), n];
});
await ta('concurrent', async () => {
  const resolvers = [];
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => new Promise(r => { resolvers.push(r); })) } });
  const p1 = WebAssembly.promising(inst.exports.run)();
  const p2 = WebAssembly.promising(inst.exports.run)();
  resolvers[1](20); resolvers[0](10);
  return [await p1, await p2];
});
await ta('reenter-while-suspended', async () => {
  let gate;
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => new Promise(r => { gate = r; })) } });
  const p1 = WebAssembly.promising(inst.exports.run)();
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  const direct = inst.exports.get();
  gate(1);
  return [direct, await p1];
});
await ta('js-frames', async () => {
  const inner = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => 1) } });
  const evil = () => inner.exports.run();
  const outer = new WebAssembly.Instance(mS, { env: { susp: evil } });
  try { await WebAssembly.promising(outer.exports.run)(); return 'no throw'; }
  catch (e) { return e.name + '|' + e.message; }
});
await ta('start-susp', async () => {
  const types = [...vec(2), 0x60, ...vec(0), ...vec(0), 0x60, ...vec(0), ...vec(1), I32];
  const imp = [...vec(1), ...str('env'), ...str('susp'), 0x00, 0x01];
  const body = [...vec(1), ...fb([], [0x10, 0x00, 0x1a])];
  const bytes = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...sec(1, types), ...sec(2, imp), ...sec(3, [...vec(1), 0x00]), ...sec(8, [0x01]), ...sec(10, body)]);
  try { new WebAssembly.Instance(new WebAssembly.Module(bytes), { env: { susp: new WebAssembly.Suspending(() => 1) } }); return 'no throw'; }
  catch (e) { return e.name + '|' + e.message; }
});
// Trap, rejection, sync throw.
await ta('trap', async () => {
  const b = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, 1, 4, 1, 0x60, 0, 0, 3, 2, 1, 0, 7, 7, 1, 3, 0x72, 0x75, 0x6e, 0, 0, 10, 5, 1, 3, 0, 0, 0x0b]);
  const i = new WebAssembly.Instance(new WebAssembly.Module(b), {});
  try { await WebAssembly.promising(i.exports.run)(); return 'no throw'; }
  catch (e) { return e.name + '|' + e.message; }
});
await ta('reject', async () => {
  const reason = new TypeError('nope');
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => Promise.reject(reason)) } });
  try { await WebAssembly.promising(inst.exports.run)(); return 'no throw'; }
  catch (e) { return [e === reason, e.name]; }
});
await ta('sync-throw', async () => {
  const inst = new WebAssembly.Instance(mS, { env: { susp: new WebAssembly.Suspending(() => { throw new RangeError('sync'); }) } });
  try { await WebAssembly.promising(inst.exports.run)(); return 'no throw'; }
  catch (e) { return [e.name, e.message]; }
});

// Arguments and conversions.
await ta('take-5', async () => {
  const inst = new WebAssembly.Instance(new WebAssembly.Module(T), { env: { susp: new WebAssembly.Suspending(() => 100), susp2: new WebAssembly.Suspending(x => x * 2) } });
  return await WebAssembly.promising(inst.exports.take)(5);
});
t('take-symbol', () => { try { WebAssembly.promising(new WebAssembly.Instance(new WebAssembly.Module(T), { env: { susp: new WebAssembly.Suspending(() => 0), susp2: new WebAssembly.Suspending(x => x) } }).exports.take)(Symbol('s')); return 'no throw'; } catch (e) { return e.name + '|' + e.message; } });
await ta('conversions', async () => {
  const tbl = Ctbl();
  const want = tbl.get(0);
  const inst = new WebAssembly.Instance(new WebAssembly.Module(C), {
    env: {
      g64: new WebAssembly.Suspending(async x => x + 1n),
      gfl: new WebAssembly.Suspending(async x => x * 2),
      gref: new WebAssembly.Suspending(async x => x),
      tbl,
    },
  });
  const r64 = await WebAssembly.promising(inst.exports.r64)();
  const rfl = await WebAssembly.promising(inst.exports.rfl)();
  const rref = await WebAssembly.promising(inst.exports.rref)();
  return [r64, rfl, rref === want];
});
console.log('done');
