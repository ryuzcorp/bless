// Workers that have the memory of the program itself: they wait for each other, and one can be ended while it does.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { writeSync } from "node:fs";
const own = Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 1, 8, 1, 96, 3, 127, 127, 126, 1, 127, 2, 16, 1, 3, 101, 110, 118, 6, 109, 101, 109, 111, 114, 121, 2, 3, 1, 4,
    3, 2, 1, 0, 7, 8, 1, 4, 119, 97, 105, 116, 0, 0, 10, 14, 1, 12, 0, 32, 0, 32, 1, 32, 2, 254, 1, 2, 0, 11);
if (isMainThread) {
    const memory = new WebAssembly.Memory({ initial: 1, maximum: 4, shared: true });
    const view = new Int32Array(memory.buffer), module = new WebAssembly.Module(own);
    const start = (name) => new Worker(new URL(import.meta.url), { workerData: { name, memory, view }, stdout: false });
    const ended = (worker) => new Promise((done) => worker.on("exit", done));

    const adders = ["a", "b", "c"].map(() => start("add"));
    await Promise.all(adders.map(ended));
    console.log("added", view[0]);

    const waiter = start("wait");
    waiter.postMessage(module);
    while (Atomics.load(view, 1) === 0) await new Promise((done) => setTimeout(done, 1));
    while (Atomics.notify(view, 2, 1) === 0) await new Promise((done) => setTimeout(done, 1));
    console.log("said", await new Promise((done) => waiter.on("message", done)), await ended(waiter));
    console.log("grown", memory.buffer.byteLength / 65536);

    const stuck = start("stuck");
    while (Atomics.load(view, 4) === 0) await new Promise((done) => setTimeout(done, 1));
    console.log("terminated", await stuck.terminate());
    const spins = start("spin");
    while (Atomics.load(view, 5) === 0) await new Promise((done) => setTimeout(done, 1));
    console.log("left with", await ended(start("leave")), await ended(start("throw").on("error", (e) => console.log("error", e.message))));
    Atomics.store(view, 6, 1);
    console.log("spun", await ended(spins));
    console.log(Atomics.wait(view, 9, 0, 5), Atomics.wait(view, 9, 1), Atomics.notify(view, 9));
} else {
    const { name, memory, view } = workerData;
    if (name === "add") for (let i = 0; i < 1000; i++) Atomics.add(view, 0, 1);
    if (name === "wait") parentPort.once("message", (module) => {
        const { wait } = new WebAssembly.Instance(module, { env: { memory } }).exports;
        Atomics.store(view, 1, 1);
        const answer = wait(8, 0, -1n);
        parentPort.postMessage([answer, wait(8, 1, -1n), wait(8, 0, 1000000n), view.buffer === memory.buffer, memory.grow(1)]);
    });
    if (name === "stuck") { Atomics.store(view, 4, 1); Atomics.wait(view, 7, 0); }
    if (name === "spin") { Atomics.store(view, 5, 1); while (Atomics.load(view, 6) === 0); }
    if (name === "leave") process.exit(7);
    if (name === "throw") throw new Error("from inside");
}
