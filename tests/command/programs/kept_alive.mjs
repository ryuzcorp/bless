// What a program goes on for, and what it does not: one of these would last for a minute.
import { MessageChannel } from "node:worker_threads";
AbortSignal.timeout(60000);
const { port1, port2 } = new MessageChannel();
console.log(port1.hasRef());
port1.on("message", (value) => { console.log(value, port1.hasRef()); port1.close(); });
setTimeout(() => port2.postMessage("late"), 20).unref();
const asked = new MessageChannel().port1;
asked.ref();
console.log(asked.hasRef());
setTimeout(() => { asked.unref(); console.log(asked.hasRef()); }, 40).unref();
process.on("exit", () => console.log("end"));
