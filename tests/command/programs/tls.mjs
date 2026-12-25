// `node:tls` and `node:https`: a server, a client that knows its authority, and one that does not.
import { readFileSync } from "node:fs";
import https from "node:https";
import tls from "node:tls";

const read = (name) => readFileSync(new URL(`keys/${name}.pem`, import.meta.url));
const key = read("key"), cert = read("cert"), ca = read("ca");
const server = tls.createServer({ key, cert, ALPNProtocols: ["x"] }, (s) => s.on("data", (d) => s.end(`tls:${d}`)));
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const ask = (options) => new Promise((ok) => {
  const seen = [];
  const c = tls.connect({ port, host: "127.0.0.1", servername: "localhost", ...options }, () => { seen.push(c.authorized, c.alpnProtocol, c.getProtocol()); c.write("hello"); });
  c.on("data", (d) => seen.push(String(d))).on("error", (e) => seen.push(e.code)).on("close", () => ok(seen));
});
console.log(await ask({ ca, ALPNProtocols: ["x"] }), await ask({}), await ask({ ca, servername: "other.example" }));
server.close();

const web = https.createServer({ key, cert }, (q, r) => r.end(`${q.method} ${q.url} ${q.socket.encrypted}`));
web.listen(0, () => {
  https.get({ port: web.address().port, host: "localhost", path: "/p", ca }, (r) => {
    r.setEncoding("utf8").on("data", (d) => console.log(r.statusCode, d)).on("end", () => { web.close(() => console.log("closed")); web.closeAllConnections(); });
  });
});
