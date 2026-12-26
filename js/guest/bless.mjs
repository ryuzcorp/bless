/// Runs JavaScript in Bless, which runs as WebAssembly in whatever runs this file. A program reaches nothing but the
/// functions it is given.

const WHAT = ['', 'log', 'timer', 'settled', 'ask'];
const text = new TextDecoder(), bytes = new TextEncoder();

export class Bless {
    #wasm;
    #handle = 0n;
    #timers = new Map();
    #programs = new Map();
    #last = 0;
    #functions;
    #log;

    /// `wasm`: the bytes of bless.wasm, or a module made of them. The names of `functions` are globals of all programs, which
    /// wait for what these answer. All that goes from one side to the other is JSON.
    static async open(wasm, { functions = {}, log = (level, line) => { console[level]?.(line); } } = {}) {
        const bless = new Bless();
        bless.#functions = functions;
        bless.#log = log;
        const module = wasm instanceof WebAssembly.Module ? wasm : await WebAssembly.compile(wasm);
        bless.#wasm = (await WebAssembly.instantiate(module, { env: {
            bless_now: () => performance.now(),
            bless_wall: () => Date.now(),
            bless_random: (at, size) => { crypto.getRandomValues(bless.#view(at, size)); },
            bless_tell: (what, at, size) => { bless[WHAT[what]](...JSON.parse(text.decode(bless.#view(at, size)))); },
        } })).exports;
        bless.#wasm.__wasm_call_ctors?.();
        bless.#handle = bless.#wasm.bless_open();
        if (bless.#handle === 0n) throw new Error('Bless does not start');
        bless.#call('define', Object.keys(functions));
        return bless;
    }

    /// The default export of the module `code`, once it is there. `modules` has the source of others by their URLs or names.
    run(code, { url = 'file:///program.js', modules = {} } = {}) {
        const id = ++this.#last;
        return new Promise((resolve, reject) => {
            this.#programs.set(id, [resolve, reject]);
            this.#call('run', { id, code, url, modules });
        });
    }

    close() {
        for (const timer of this.#timers.values()) clearTimeout(timer);
        for (const [, reject] of this.#programs.values()) reject(new Error('Bless was closed'));
        this.#timers.clear();
        this.#programs.clear();
        this.#wasm.bless_close(this.#handle);
        this.#handle = 0n;
    }

    /// Memory that grows leaves its old views empty.
    #view(at, size) { return new Uint8Array(this.#wasm.memory.buffer, at >>> 0, size >>> 0); }

    #put(value) {
        const given = bytes.encode(value), at = this.#wasm.blood_alloc(given.length || 1, 16) >>> 0;
        if (at === 0) throw new RangeError('Bless has no memory left');
        this.#view(at, given.length).set(given);
        return [at, given.length];
    }

    #send(name, args) {
        const given = [...this.#put(name), ...this.#put(JSON.stringify(args))];
        const size = Number(this.#wasm.bless_call(this.#handle, ...given));
        for (const i of [0, 2]) this.#wasm.blood_free(given[i], given[i + 1] || 1);
        if (size >= 0) return;
        const length = -1 - size, at = this.#wasm.blood_alloc(length || 1, 16) >>> 0;
        this.#wasm.bless_answer(this.#handle, at, length);
        const why = text.decode(this.#view(at, length));
        this.#wasm.blood_free(at, length || 1);
        throw new Error(why);
    }

    #call(name, ...args) {
        if (this.#handle === 0n) throw new Error('Bless was closed');
        this.#send(name, args);
        this.#send('settle', []);
    }

    // What programs ask for. Nothing of it may call Bless before this has returned.

    log(level, line) { this.#log(level, line); }

    timer(id, delay) {
        clearTimeout(this.#timers.get(id));
        this.#timers.delete(id);
        if (delay === null) return;
        // Node counts from the start of its turn, so that its timers can be early for one who has worked since.
        const due = performance.now() + delay;
        const ring = () => {
            const left = due - performance.now();
            if (left > 0) { this.#timers.set(id, setTimeout(ring, left)); return; }
            this.#timers.delete(id);
            this.#call('timer', id);
        };
        this.#timers.set(id, setTimeout(ring, delay));
    }

    settled(id, isOk, value) {
        const [resolve, reject] = this.#programs.get(id);
        this.#programs.delete(id);
        if (isOk) resolve(JSON.parse(value)); else reject(new Error(value));
    }

    async ask(question, name, args) {
        let answer;
        try { answer = [true, await this.#functions[name](...args) ?? null]; } catch (e) { answer = [false, String(e?.message ?? e)]; }
        await null;
        if (this.#handle !== 0n) this.#call('answer', question, ...answer);
    }
}
