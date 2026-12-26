// What a program learns of the machine and of its own process. Only what is the same everywhere is printed.
import os from "node:os";

const kinds = (value) => value === null || typeof value !== "object" ? typeof value : Array.isArray(value) ? [value.length > 0, kinds(value[0])] : Object.fromEntries(Object.entries(value).map(([key, one]) => [key, kinds(one)]));
for (const name of ["availableParallelism", "cpus", "endianness", "freemem", "homedir", "hostname", "loadavg", "platform", "release", "totalmem", "type", "uptime", "version", "userInfo", "getPriority"]) console.log(name, kinds(os[name]()));
console.log(os.networkInterfaces().lo[0], os.totalmem() > os.freemem(), os.uptime() > 0, os.arch() === process.arch, os.userInfo().uid === process.geteuid(), os.getPriority(process.pid) === os.getPriority());
for (const [name, value] of [["TMPDIR", "/one/"], ["TMPDIR", "/"], ["TMPDIR", ""]]) { process.env[name] = value; delete process.env.TMP; delete process.env.TEMP; console.log(os.tmpdir()); }
process.env.HOME = "/some/where";
console.log(os.homedir(), `${os.homedir}`, +os.totalmem === os.totalmem(), Buffer.isBuffer(os.userInfo({ encoding: "buffer" }).username));
console.log(kinds(process.memoryUsage()), process.memoryUsage.rss() > 1e6, kinds(process.cpuUsage()), Object.keys(process.resourceUsage()), process.resourceUsage().maxRSS > 1e3);
const before = process.umask(0o27);
console.log(process.umask().toString(8), process.umask(before).toString(8), process.umask() === before);
for (const run of [() => os.getPriority("1"), () => os.setPriority(99), () => os.getPriority(99999999), () => os.getPriority(-1), () => process.cpuUsage(1), () => process.cpuUsage({ user: -1, system: 1 }), () => process.umask("9")]) try { console.log(run()); } catch (e) { console.log(e.name, e.code, e.message); }
// The time of a program starts with it, and is finer than milliseconds.
const times = Array.from({ length: 200 }, () => performance.now());
console.log(times[0] > 0 && times[0] < 60_000, times.some((time) => time % 1 !== 0), Math.abs(performance.timeOrigin + performance.now() - Date.now()) < 50, times.every((time, i) => i === 0 || time >= times[i - 1]));
const memory = process.memoryUsage(), kept = [Buffer.alloc(5_000_000), Array.from({ length: 50_000 }, () => ({}))]; const after = process.memoryUsage();
console.log(memory.heapUsed > 100_000, memory.heapUsed <= memory.heapTotal, after.heapUsed > memory.heapUsed, kept.length);
