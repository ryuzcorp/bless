const { Worker, isMainThread, parentPort, workerData, threadId, MessageChannel, receiveMessageOnPort, BroadcastChannel, setEnvironmentData, getEnvironmentData } = require("worker_threads");
const ended = (worker) => new Promise((resolve) => { worker.on("exit", resolve); });
if (!isMainThread) {
  const { mode, port } = workerData;
  if (mode === "echo") parentPort.on("message", (message) => { if (message === "end") parentPort.close(); else parentPort.postMessage([message, threadId, process.argv.slice(2), process.env.ASKED, getEnvironmentData("shared")]); });
  if (mode === "throw") { const error = new TypeError("thrown in a worker"); error.code = "E_OWN"; throw error; }
  if (mode === "exit") { parentPort.postMessage("last word"); process.exit(7); }
  if (mode === "port") port.postMessage({ from: "worker", again: port instanceof MessagePort });
  if (mode === "port") port.once("message", (message) => { port.postMessage(["heard", message]); port.close(); });
  if (mode === "wait") { parentPort.once("message", ({ port }) => { parentPort.postMessage(receiveMessageOnPort(port)); }); }
  if (mode === "cast") { const all = new BroadcastChannel("news"); all.onmessage = ({ data }) => { all.postMessage(`${data}, heard`); all.close(); parentPort.close(); }; parentPort.on("message", () => {}); parentPort.postMessage("listens"); }
} else (async () => {
  setEnvironmentData("shared", new Map([[1, 2]]));
  const echo = new Worker(__filename, { workerData: { mode: "echo" }, argv: ["x", 1], env: { ...process.env, ASKED: "yes" } });
  echo.on("online", () => { console.log("online", echo.threadId); });
  echo.on("message", (message) => { console.log(message); });
  echo.postMessage({ date: new Date(0), set: new Set([1n]), bytes: new Uint8Array([1, 2]), text: "ż\n" }); echo.postMessage("end");
  console.log("exit", await ended(echo), echo.threadId);

  const thrower = new Worker(__filename, { workerData: { mode: "throw" } });
  thrower.on("error", (error) => { console.log(error instanceof TypeError, error.message, error.code, /workers\.cjs/.test(error.stack)); });
  console.log("exit", await ended(thrower));

  const leaver = new Worker(__filename, { workerData: { mode: "exit" } });
  leaver.on("message", (message) => { console.log(message); });
  console.log("exit", await ended(leaver));

  const { port1, port2 } = new MessageChannel();
  const porter = new Worker(__filename, { workerData: { mode: "port", port: port2 }, transferList: [port2] });
  port1.on("message", (message) => { console.log(message); if (message.from) port1.postMessage("back"); });
  port1.on("close", () => { console.log("port closed"); });
  await ended(porter);

  const waiter = new Worker(__filename, { workerData: { mode: "wait" } }), between = new MessageChannel();
  waiter.on("message", (message) => { console.log(message); });
  between.port1.postMessage({ early: true }); waiter.postMessage({ port: between.port2 }, [between.port2]);
  await ended(waiter); between.port1.close();

  const news = new BroadcastChannel("news"), hearer = new Worker(__filename, { workerData: { mode: "cast" } });
  hearer.on("message", () => { news.postMessage("news"); });
  news.onmessage = ({ data }) => { console.log(data); news.close(); };
  await ended(hearer);

  const busy = new Worker("while (true);", { eval: true });
  busy.on("online", () => { setTimeout(() => { busy.terminate().then((code) => { console.log("terminated", code); }); }, 20); });
  console.log("exit", await ended(busy));

  const piped = new Worker("process.stdin.pipe(process.stdout); console.error('err');", { eval: true, stdin: true, stdout: true, stderr: true });
  let out = ""; piped.stdout.on("data", (part) => { out += part; }); piped.stderr.on("data", (part) => { console.log("err:", String(part)); });
  piped.stdin.end("through"); await ended(piped); setImmediate(() => { console.log(out); });
  try { new Worker("relative.js"); } catch (e) { console.log(e.code); }
  try { new Worker(__filename, { workerData: () => {} }); } catch (e) { console.log(e.name); }
})();
