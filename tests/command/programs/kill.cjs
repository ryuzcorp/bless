// `process.kill`: groups of processes, which is how a tool that starts others passes Ctrl+C on, and what it refuses.
const { spawn } = require("child_process");
const attempt = (...given) => { try { return process.kill(...given); } catch (e) { return [e.name, e.message, e.code, e.errno, e.syscall]; } };
for (const [pid, signal] of [["x"], [undefined], [1.5, 0], [1, 0], [99999999, 0], ["99999999", 0], [-99999999, "SIGTERM"]]) console.log(pid, attempt(pid, signal));
console.log(attempt(process.pid, 999), attempt(process.pid, "NOPE"), attempt(String(process.pid), 0));

// A shell and what it started, in a group of their own.
const group = spawn("sh", ["-c", "sleep 20 & echo $!; wait"], { detached: true });
group.stdout.once("data", (line) => {
  const inner = Number(line); console.log(attempt(-group.pid, 0), attempt(inner, 0), attempt(-group.pid, "SIGINT"), attempt(-group.pid, "SIGKILL"));
  group.once("close", (...ended) => {
    console.log(ended);
    // Whoever takes care of orphans may need a moment.
    const look = setInterval(() => { const one = attempt(-group.pid, 0); if (one !== true) { console.log(one); clearInterval(look); } }, 10);
  });
});
