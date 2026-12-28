// What is piped into the standard output does not end it.
const { Readable, Stream } = require("stream"), { spawn } = require("child_process");
(async () => {
  await new Promise((resolve) => Readable.from(["one\n"]).on("end", resolve).pipe(process.stdout)); console.log("after a pipe");
  const old = new Stream(); old.pipe(process.stdout); old.emit("data", "two\n"); old.emit("end"); old.emit("close"); console.log("after an old one");
  const child = spawn("echo", ["three"]); child.stdout.pipe(process.stdout); await new Promise((resolve) => child.on("close", resolve)); console.log("after a child");
  console.log(process.stdout.writable, process.stdout._isStdio, process.stdout.isTTY);
})();
