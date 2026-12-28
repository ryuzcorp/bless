const { spawn, exec, execFile, execFileSync, execSync, spawnSync, fork } = require("child_process");
const { promisify } = require("util");
const heard = (child) => new Promise((resolve) => {
  let out = "", err = "";
  child.stdout?.on("data", (part) => { out += part; }); child.stderr?.on("data", (part) => { err += part; });
  child.on("error", (e) => { resolve([e.code, e.syscall, e.path, e.spawnargs]); });
  child.on("close", (code, signal) => { resolve([code, signal, out, err]); });
});
if (process.argv[2] === "child") {
  process.on("message", (message) => {
    if (message === "bye") return process.disconnect();
    process.send({ got: message, args: process.argv.slice(3) });
  });
  process.send("ready");
  process.on("disconnect", () => { process.exitCode = 5; });
} else (async () => {
  console.log(await heard(spawn("sh", ["-c", "echo out; echo err >&2; exit 3"])));
  const cat = spawn("cat"); cat.stdin.write("one "); cat.stdin.end("two");
  console.log(await heard(cat));
  const large = "x".repeat(300000);
  const both = spawn("cat"); both.stdin.end(large);
  console.log((await heard(both))[2] === large);
  console.log(await heard(spawn("no-such-program", ["a"])), await heard(spawn("true", { cwd: "/no/such" })));
  const sleeper = spawn("sleep", ["10"]); setTimeout(() => { console.log(sleeper.kill(), sleeper.killed); }, 20);
  console.log(await heard(sleeper), sleeper.signalCode, sleeper.kill());
  console.log(await heard(spawn("sh", ["-c", "echo $A$B"], { env: { A: "1", PATH: process.env.PATH } })), await heard(spawn("pwd", { cwd: "/" })));
  spawn("echo", ["inherited"], { stdio: "inherit" }).on("exit", (code) => { console.log("exit", code); });
  await new Promise((resolve) => { setTimeout(resolve, 60); });
  exec("echo $0; exit 2", (error, stdout) => { console.log(error.code, error.cmd, stdout); });
  await new Promise((resolve) => { setTimeout(resolve, 60); });
  console.log(await promisify(execFile)("echo", ["a b"]), await promisify(exec)("printf 5").then(({ stdout }) => stdout));
  await promisify(exec)("sleep 5", { timeout: 30 }).catch((e) => { console.log(e.killed, e.signal); });
  await promisify(exec)("yes", { maxBuffer: 100 }).catch((e) => { console.log(e.code, e.stdout.length); });
  const abort = new AbortController(); setTimeout(() => { abort.abort(); }, 20);
  await promisify(exec)("sleep 5", { signal: abort.signal }).catch((e) => { console.log(e.name, e.code); });

  console.log(execSync("cat; echo err >&2", { input: "from input", stdio: ["pipe", "pipe", "ignore"] }).toString(), execFileSync("echo", ["x"], { encoding: "utf8" }));
  try { execSync("echo no; exit 4", { stdio: "pipe" }); } catch (e) { console.log(e.status, e.message, String(e.stdout)); }
  const { status, signal, stdout, error } = spawnSync("sh", ["-c", "kill -9 $$"]); console.log(status, signal, stdout, error);
  console.log(spawnSync("nope").error.message, spawnSync("sleep", ["5"], { timeout: 30 }).error.code, spawnSync("yes", { maxBuffer: 10 }).stdout.length >= 10);
  console.log(spawnSync("cat", { input: large }).stdout.length);

  const child = fork(__filename, ["child", "a"]);
  child.on("message", (message) => {
    console.log("parent:", message);
    if (message === "ready") { child.send({ n: [1, null, "ż"] }); child.send("bye"); }
  });
  // Either of the two may be seen first.
  let left; child.on("disconnect", () => { left = child.connected; });
  child.on("exit", (code) => { console.log("child exit", code); });
  const { default: { once } } = await import("events"); await once(child, "close"); console.log("disconnected", left);

  process.once("SIGUSR2", (name, number) => { console.log(name, number); clearInterval(alive); });
  const alive = setInterval(() => {}, 1000); process.kill(process.pid, "SIGUSR2");
})();
