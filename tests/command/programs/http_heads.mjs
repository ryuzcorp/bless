// What middleware such as `compression`, `on-headers` and `express-session` does with a response: it puts itself in the way of its head.
import http from "node:http";
const requests = {
  "/late": (res, log) => { const { writeHead } = res; res.writeHead = function (...args) { log(args); this.setHeader("x-late", "1"); return writeHead.apply(this, args); }; res.statusCode = 202; res.end("a"); },
  "/late-write": (res, log) => { const { writeHead } = res; res.writeHead = function (...args) { log(args); this.setHeader("x-late", "1"); return writeHead.apply(this, args); }; res.write("a"); res.end("b"); },
  "/late-flush": (res, log) => { const { writeHead } = res; res.writeHead = function (...args) { log(args); this.setHeader("x-late", "1"); return writeHead.apply(this, args); }; res.flushHeaders(); res.end("b"); },
  "/implicit": (res, log) => { log(res._header, res.headersSent); res.setHeader("content-length", 1); res._implicitHeader(); log(res._header.split("\r\n")[0], res.headersSent); res.end("a"); },
};
const server = http.createServer((req, res) => requests[req.url](res, (...args) => console.log(req.url, ...args)));
server.listen(0, async () => {
  for (const path of Object.keys(requests)) {
    const answer = await fetch(`http://localhost:${server.address().port}${path}`);
    console.log(path, answer.status, answer.headers.get("x-late"), answer.headers.get("content-length"), await answer.text());
  }
  for (const { prototype } of [http.OutgoingMessage, http.ClientRequest]) { console.log(typeof prototype._implicitHeader); }
  try { new http.OutgoingMessage()._implicitHeader(); } catch (e) { console.log(e.code, e.message); }
  server.close();
});
