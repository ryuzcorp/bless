// A server of `node:http` and its client, which keeps the connection.
import http from "node:http";
const server = http.createServer((req, res) => {
  let body = ""; req.on("data", (d) => { body += d; }).on("end", () => {
    if (req.url === "/chunks") { res.write("a"); setTimeout(() => { res.write("bc"); res.end("d"); }, 10); return; }
    res.setHeader("X-A", ["1", "2"]); res.writeHead(201, { "Content-Type": "text/plain" }); res.end(`${req.method} ${req.url} ${req.headers.host.split(":")[0]} ${body}`);
  });
});
server.listen(0, async () => {
  const { port } = server.address();
  const ask = (path, options = {}, body) => new Promise((ok, no) => { const r = http.request({ port, path, ...options }, (res) => { let t = ""; res.setEncoding("utf8").on("data", (d) => { t += d; }).on("end", () => ok([res.statusCode, res.statusMessage, t, { ...res.headers, date: typeof res.headers.date }, r.reusedSocket])); }); r.on("error", no); r.end(body); });
  console.log(await ask("/x"));
  console.log(await ask("/y", { method: "POST" }, "hello"));
  console.log(await ask("/chunks"));
  server.close(() => console.log("closed"));
});
