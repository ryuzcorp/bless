// Sockets of `node:net`: a server and its clients, one after the other.
import { once } from "node:events";
import { existsSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";

const server = net.createServer((s) => s.on("data", (d) => s.write(`echo:${d}`)).on("end", () => console.log("server end")));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const { port, family } = server.address();
console.log(typeof port, family, server.listening);
const c = net.connect(port, "127.0.0.1");
await once(c, "connect");
console.log(c.remoteAddress, c.remotePort === port, c.readyState);
c.write("hi");
const [data] = await once(c, "data");
console.log(String(data), Buffer.isBuffer(data));
c.end();
console.log(await once(c, "close"), c.bytesRead, c.bytesWritten, c.readyState);
await new Promise((ok) => server.close(ok));

const failed = async (...to) => { const [e] = await once(net.connect(...to), "error").catch((e) => [e]); return [e.name, e.message, e.code, e.errno, e.syscall, e.address, e.port === port, e.errors?.length].join().replaceAll(port, "PORT"); };
console.log(await failed(port, "127.0.0.1"));
console.log(await failed(port, "localhost"));

const path = `${tmpdir()}/bless-net-${process.pid}.sock`;
const echo = net.createServer((s) => s.pipe(s));
echo.listen(path);
await once(echo, "listening");
const big = net.connect(path);
let n = 0;
big.on("data", (d) => { n += d.length; }).end(Buffer.alloc(3e6, 7));
await once(big, "close");
const address = echo.address();
echo.close();
console.log(address === path, n, existsSync(path));
