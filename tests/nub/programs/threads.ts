// The same goes for what a program starts.
import { fork } from "node:child_process";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { helper } from "./lib/util";
interface Message { twice: number }
if (process.argv[2] === "child") process.send!({ child: helper(4) });
else if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url), { workerData: 21 });
  worker.on("message", (message: Message) => { console.log(message); });
  worker.on("exit", (code) => {
    console.log("thread", code);
    const child = fork(import.meta.filename, ["child"]);
    child.on("message", (message) => { console.log(message); });
    child.on("exit", (code) => { console.log("child", code); });
  });
} else parentPort!.postMessage({ twice: helper(workerData as number) } satisfies Message);
