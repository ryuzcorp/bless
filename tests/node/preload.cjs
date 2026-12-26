// Runs what Node's tests give to `node:test`, which Bless does not have: in order, and the first that fails ends it.
"use strict";
const { registerHooks } = require("node:module");
const { pathToFileURL } = require("node:url");

const settings = (args) => ({ name: args.find((a) => typeof a === "string"), run: args.find((a) => typeof a === "function"), options: args.find((a) => typeof a === "object") ?? {} });
const each = (list) => async (...args) => { for (const run of list) await run(...args); };
let suite = { before: [], after: [], beforeEach: [], afterEach: [], tests: [] }, isRunning = false;
const main = suite;

class Mock {
  #undo = [];
  fn(original = () => {}, implementation = original) {
    const calls = [], mock = {
      calls, callCount: () => calls.length, resetCalls: () => { calls.length = 0; },
      mockImplementation: (next) => { implementation = next; }, restore: () => { implementation = original; },
    };
    return Object.assign(function (...args) {
      const call = { arguments: args, this: this, target: new.target };
      calls.push(call);
      try { return call.result = new.target ? Reflect.construct(implementation, args, new.target) : Reflect.apply(implementation, this, args); }
      catch (error) { call.error = error; throw error; }
    }, { mock });
  }
  method(object, name, implementation) {
    const original = object[name], isOwn = Object.hasOwn(object, name), made = this.fn(original, typeof implementation === "function" ? implementation : original);
    object[name] = made;
    const restore = made.mock.restore = () => { if (isOwn) object[name] = original; else delete object[name]; };
    this.#undo.push(restore);
    return made;
  }
  restoreAll() { for (const undo of this.#undo.splice(0)) undo(); }
  reset() { this.restoreAll(); }
}
const mock = new Mock();
const context = (name) => ({
  name, mock: new Mock(), signal: new AbortController().signal, assert: require("node:assert"), diagnostic() {}, plan() {}, skip() {}, todo() {},
  test: (...args) => one(settings(args), suite), after(run) { suite.after.push(run); }, before: (run) => run(),
});
const one = async ({ name, run, options }, within) => {
  if (options.skip || options.todo || !run) return;
  const t = context(name);
  await each(within.beforeEach)(t);
  await (run.length > 1 ? new Promise((done, fail) => { run(t, (error) => { if (error) fail(error); else done(); }); }) : run(t));
  await each(within.afterEach)(t);
  t.mock.restoreAll();
};
const all = async (within) => {
  const before = suite;
  suite = within;
  await each(within.before)();
  for (const test of within.tests) await test();
  await each(within.after)();
  suite = before;
};
const test = (...args) => {
  const given = settings(args), within = suite;
  return new Promise((done, fail) => {
    within.tests.push(() => one(given, within).then(done, (error) => { fail(error); throw error; }));
    if (!isRunning) { isRunning = true; setImmediate(() => all(main)); }
  });
};
const describe = (...args) => {
  const { run, options } = settings(args), outer = suite, inner = { before: [], after: [], beforeEach: [...outer.beforeEach], afterEach: [...outer.afterEach], tests: [] };
  if (options.skip || options.todo || !run) return;
  suite = inner;
  const made = run({});
  suite = outer;
  outer.tests.push(async () => { await made; await all(inner); });
  if (!isRunning) { isRunning = true; setImmediate(() => all(main)); }
};
for (const run of [test, describe]) {
  run.skip = run.todo = () => {};
  run.only = run;
}
const hook = (name) => (run) => { suite[name].push(run); };
Object.assign(test, { test, it: test, describe, suite: describe, mock, before: hook("before"), after: hook("after"), beforeEach: hook("beforeEach"), afterEach: hook("afterEach") });

// They ask for this name to know whether there is cryptography.
Object.defineProperty(process, "versions", { value: { ...process.versions, openssl: "3.5.4" }, configurable: true, enumerable: true });

module.exports = test;
registerHooks({ resolve: (specifier, given, next) => specifier === "node:test" ? { url: pathToFileURL(__filename).href, shortCircuit: true } : next(specifier, given) });
