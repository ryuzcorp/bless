// Shared memory that is there after the worker, as in the synchronous functions of esbuild.
const { Worker, MessageChannel, receiveMessageOnPort } = require("node:worker_threads");
const { port1, port2 } = new MessageChannel();
const worker = new Worker(`require("node:worker_threads").parentPort.on("message", ({ port, view }) => {
    port.postMessage({ answer: 42 }); Atomics.add(view, 0, 1); Atomics.notify(view, 0);
})`, { eval: true });
worker.unref();
const view = new Int32Array(new SharedArrayBuffer(4));
worker.postMessage({ port: port2, view }, [port2]);
console.log(Atomics.wait(view, 0, 0) !== "timed-out", view[0], receiveMessageOnPort(port1));
