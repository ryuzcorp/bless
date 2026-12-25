import * as ah from "node:async_hooks";
console.log(Object.keys(ah).sort().join());
const s = new ah.AsyncLocalStorage();
try { s.enterWith(5); console.log(s.getStore()); await 1; console.log(s.getStore()); setTimeout(() => console.log("t", s.getStore())); s.disable(); console.log(s.getStore()); } catch (e) { console.log(e.message); }
s.run(1, () => { s.enterWith(2); console.log(s.getStore()); }); console.log(s.getStore());
s.run(1, () => s.exit(() => console.log(s.getStore())));
const f = ah.AsyncResource.bind(function (a, b) { return [this === undefined, a, b]; }, "Y"); console.log(f(1, 2), f.length, Object.keys(f));
import http from "node:http"; import net from "node:net";
const als = new ah.AsyncLocalStorage(); const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
const server = http.createServer((q, r) => { als.run(q.url, () => setTimeout(() => { r.write("a"); r.end(als.getStore()); }, 3)); }).listen(0, async () => {
  const port = server.address().port;
  await Promise.all(["/1", "/2", "/3"].map((path) => new Promise((done) => als.run(path, () => http.get({ port, path, agent }, (r) => { let t = ""; const seen = [als.getStore()]; r.on("data", (d) => { t += d; seen.push(als.getStore()); }); r.on("end", () => { console.log(path, t, [...new Set(seen)], als.getStore()); done(); }); })))));
  await als.run("sock", () => new Promise((done) => { const c = net.connect(port, () => { console.log("connect", als.getStore()); c.write("GET /x HTTP/1.0\r\n\r\n"); }); c.on("data", () => {}); c.on("close", () => { console.log("close", als.getStore()); done(); }); }));
  await als.run("f", async () => { const r = await fetch(`http://127.0.0.1:${port}/f`); console.log(await r.text(), als.getStore()); });
  agent.destroy(); server.close(); server.closeAllConnections();
});
