// `import()` in code made at run time belongs to the file that made it.
const made = {
    eval: () => eval('import("./made_code/value.mjs")'),
    indirect: () => (0, eval)('import("./made_code/value.mjs")'),
    Function: () => new Function("name", "return import(name)")("./made_code/value.mjs"),
    later: () => new Function("name", "return () => import(name)")("./made_code/value.mjs")(),
    nested: () => new Function("return new Function('return import(\"./made_code/value.mjs\")')")()(),
    elsewhere: () => require("./made_code/maker.cjs")("./value.mjs"),
    builtin: () => new Function("return import('node:path')")(),
    missing: () => new Function("return import('./made_code/none.mjs')")(),
};
(async () => {
    for (const [name, run] of Object.entries(made)) {
        try { console.log(name, typeof (await run()).default); } catch (error) { console.log(name, error.code); }
    }
})();
