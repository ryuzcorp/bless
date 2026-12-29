// `WebSocket` of the command, against a server beside it: what it sends, what it hears, what it throws.
import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import { readFileSync } from "node:fs";

const log = (...a) => console.log(...a);
const wt = (p, ms, tag) => Promise.race([p, new Promise((_, rej) => setTimeout(() => { rej(new Error("TIMEOUT " + tag)); }, ms))]);
const read = (name) => readFileSync(new URL(`keys/${name}.pem`, import.meta.url));

// A frame the server sends.
const frame = (opcode, payload, fin = true, rsv1 = false) => {
  const b = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const head = [(fin ? 0x80 : 0) | (rsv1 ? 0x40 : 0) | opcode];
  if (b.length < 126) head.push(b.length);
  else if (b.length < 65536) { head.push(126, b.length >> 8, b.length & 255); }
  else head.push(127, 0, 0, 0, 0, (b.length >>> 24) & 255, (b.length >>> 16) & 255, (b.length >>> 8) & 255, b.length & 255);
  return Buffer.concat([Buffer.from(head), b]);
};
// The frames the client sent, unmasked.
const readClient = (data) => {
  const out = [];
  let at = 0;
  while (at + 2 <= data.length) {
    const fin = (data[at] & 0x80) !== 0, opcode = data[at] & 0x0f, len = data[at + 1] & 0x7f, masked = (data[at + 1] & 0x80) !== 0;
    let head = 2;
    if (len === 126) head = 4; else if (len === 127) head = 10;
    if (at + head > data.length) break;
    let size = len;
    if (len === 126) size = data.readUInt16BE(at + 2);
    else if (len === 127) size = Number(data.readBigUInt64BE(at + 2));
    const mask = masked ? data.slice(at + head, at + head + 4) : null;
    const start = at + head + (masked ? 4 : 0);
    if (start + size > data.length) break;
    const pay = data.slice(start, start + size);
    if (masked) for (let i = 0; i < pay.length; i++) pay[i] ^= mask[i % 4];
    out.push([fin, opcode, pay]);
    at = start + size;
  }
  return out;
};
// An HTTP server that speaks the upgrade the test asks for.
const serve = (behavior) => new Promise((done) => {
  const s = http.createServer();
  s.on("upgrade", async (q, sock, head) => {
    const { createHash } = await import("node:crypto");
    const key = (q.headers["sec-websocket-key"] ?? "").trim();
    behavior.onHead?.(q);
    const digest = createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
    const extra = behavior.extraHeaders ?? "";
    sock.write(`HTTP/1.1 101 x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${digest}\r\n${extra}\r\n`);
    behavior.onOpen?.(sock);
    sock.on("data", (c) => behavior.onData?.(sock, c));
  });
  s.listen(0, () => done([s, s.address().port]));
});
const show = (n, f) => { try { const v = f(); log(n, "=>", v === undefined ? "undefined" : JSON.stringify(v)); } catch (e) { log(n, "THREW", e.constructor.name, e.name, e.code, JSON.stringify(e.message)); } };

// The constructor and the properties.
show("noarg", () => new WebSocket());
show("bad-url", () => new WebSocket("nota"));
show("bad-scheme", () => new WebSocket("ftp://x/"));
show("fragment", () => new WebSocket("ws://x/#f"));
show("proto-dup", () => new WebSocket("ws://x/", ["a", "A"]));
show("proto-bad", () => new WebSocket("ws://x/", ["a b"]));
show("proto-empty", () => new WebSocket("ws://x/", [""]));
show("proto-gen", () => { new WebSocket("ws://127.0.0.1:1/", (function* () { yield "a"; })()); return "made"; });
show("proto-null", () => { new WebSocket("ws://127.0.0.1:1/", null); return "made"; });
show("proto-num", () => { new WebSocket("ws://127.0.0.1:1/", 5); return "made"; });
show("proto-numiter", () => new WebSocket("ws://127.0.0.1:1/", { [Symbol.iterator]: 5 }));
show("proto-nulliter", () => new WebSocket("ws://127.0.0.1:1/", { [Symbol.iterator]: null }));
show("send-arity", () => new WebSocket("ws://127.0.0.1:1/").send());
show("close-bad", () => new WebSocket("ws://127.0.0.1:1/").close(999));
show("close-long", () => new WebSocket("ws://127.0.0.1:1/").close(1000, "x".repeat(200)));
{
  const w = new WebSocket("ws://127.0.0.1:1/");
  w.onerror = () => {}; w.onclose = () => {};
  log("statics", [WebSocket.CONNECTING, WebSocket.OPEN, WebSocket.CLOSING, WebSocket.CLOSED].join(","));
  log("tag", Object.prototype.toString.call(w), w instanceof EventTarget, w instanceof WebSocket);
  log("init", [w.readyState, w.url, w.bufferedAmount, w.extensions, w.protocol, w.binaryType, w.onopen, w.onmessage].map(String).join("|"));
  w.binaryType = "nope";
  log("binaryType-bad", w.binaryType);
  const o = { handleEvent() {} };
  w.onmessage = o;
  log("handler-obj", w.onmessage === o);
  w.onmessage = 5;
  log("handler-num", w.onmessage);
  show("send-early", () => w.send("x"));
  try { WebSocket.prototype.send.call({}, "x"); } catch (e) { log("brand", e.constructor.name, JSON.stringify(e.message)); }
  show("ce-code", () => new CloseEvent("close", { code: 999 }).code);
  w.close(1000.5);
  log("close-after", w.readyState);
}

const results = [];
// A refused handshake: error and close.
{
  const [s, port] = await serve({ onOpen() {} });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`, ["a"]);
  const c = await wt(new Promise((k) => {
    ws.onerror = (e) => results.push("offered-unselected-err " + e.constructor.name);
    ws.onclose = (e) => k(e);
  }), 3000, "offered");
  log("offered-unselected", c.code, JSON.stringify(c.reason), c.wasClean, results.join(";"));
  s.close();
}
// Text, binary, origin, ping, fragmentation, close.
{
  let serverSaw = [];
  const [s, port] = await serve({
    onOpen(sock) {
      setTimeout(() => {
        sock.write(frame(1, "héllo"));
        sock.write(frame(2, [1, 2, 3]));
        sock.write(frame(1, "a", false));
        sock.write(frame(9, "pp"));
        sock.write(frame(0, "b"));
      }, 20);
    },
    onData(sock, data) {
      for (const [f, o, p] of readClient(data)) {
        serverSaw.push(o + ":" + p.toString("hex"));
        if (o === 8) {
          sock.write(frame(8, p.slice(0, 2)));
          setTimeout(() => sock.destroy(), 30);
        }
      }
    },
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/p?q=1`);
  const seen = [];
  const done = new Promise((k) => { ws.onclose = (e) => k(e); });
  ws.onopen = () => seen.push("open|" + ws.extensions + "|" + ws.protocol);
  ws.onmessage = (e) => {
    const d = typeof e.data === "string" ? e.data : `${e.data.constructor.name}:${e.data.size}`;
    seen.push(`msg|${d}|${e.origin === `ws://127.0.0.1:${port}`}`);
    if (seen.filter((x) => x.startsWith("msg")).length === 3) ws.close(1000, "done");
  };
  ws.onerror = (e) => seen.push("err|" + e.constructor.name);
  const c = await wt(done, 4000, "echo");
  await new Promise((k) => setTimeout(k, 100));
  s.close();
  log("echo", JSON.stringify(seen), "close", c.code, JSON.stringify(c.reason), c.wasClean, "server", JSON.stringify(serverSaw));
}
// A shared buffer is text, and a view on one too; a detached one throws.
{
  const [s, port] = await serve({
    onOpen() {},
    onData(sock, data) {
      for (const [f, o, p] of readClient(data)) {
        if (o === 1 || o === 2) sock.write(frame(o, p));
        else if (o === 8) setTimeout(() => sock.destroy(), 30);
      }
    },
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const seen = [];
  const done = new Promise((k) => { ws.onclose = (e) => k(e); });
  ws.onopen = () => {
    const shared = new SharedArrayBuffer(4);
    new Uint8Array(shared).set([9, 9, 9, 9]);
    ws.send(shared);
    ws.send(new Uint8Array(shared));
    const ab = new ArrayBuffer(2);
    const view = new Uint8Array(ab);
    structuredClone(ab, { transfer: [ab] });
    show("send-detached", () => ws.send(view));
    show("send-detached-buffer", () => ws.send(ab));
  };
  ws.onmessage = (e) => {
    seen.push(typeof e.data === "string" ? `msg|${e.data}` : `msg|${e.data.constructor.name}:${e.data.size}`);
    if (seen.filter((x) => x.startsWith("msg")).length === 2) ws.close();
  };
  ws.onerror = (e) => seen.push("err|" + e.constructor.name);
  const c = await wt(done, 3000, "shared");
  s.close();
  log("shared", JSON.stringify(seen), "close", c.code, JSON.stringify(c.reason), c.wasClean);
}
// The server closes; the client echoes only the code.
{
  const [s, port] = await serve({
    onOpen(sock) { setTimeout(() => sock.write(frame(8, Buffer.concat([Buffer.from([0x03, 0xe8]), Buffer.from("bye")]))), 20); },
    onData(sock, data) {
      log("echo-code", JSON.stringify(readClient(data).map(([f, o, p]) => [f, o, p.toString("hex")])));
      setTimeout(() => sock.destroy(), 30);
    },
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const c = await wt(new Promise((k) => { ws.onerror = (e) => log("e-close-err", e.constructor.name); ws.onclose = (e) => k(e); }), 3000, "e");
  log("e-close", c.code, JSON.stringify(c.reason), c.wasClean);
  s.close();
}
// The server goes away without a close frame.
{
  const [s, port] = await serve({ onOpen(sock) { setTimeout(() => { sock.write(frame(1, "hi")); setTimeout(() => sock.destroy(), 30); }, 20); } });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const c = await wt(new Promise((k) => {
    let msgs = [];
    ws.onerror = (e) => msgs.push("err|" + e.constructor.name + "|" + e.message);
    ws.onmessage = (e) => msgs.push("msg|" + e.data);
    ws.onclose = (e) => k([e, msgs]);
  }), 3000, "drop");
  log("drop", c[0].code, JSON.stringify(c[0].reason), c[0].wasClean, JSON.stringify(c[1]));
  s.close();
}
// Bad frames: invalid UTF-8, RSV1, masked, bad opcode.
for (const [name, make] of [
  ["utf8", () => frame(1, [0xff, 0xfe])],
  ["rsv1", () => { const f = frame(1, "x"); f[0] |= 0x40; return f; }],
  ["opcode", () => frame(3, "x")],
  ["continuation", () => frame(0, "x")],
  ["empty-then-text", () => [frame(1, [], false), frame(1, "x")]],
]) {
  const [s, port] = await serve({
    onOpen(sock) { setTimeout(() => { for (const f of [make()].flat()) sock.write(f); setTimeout(() => sock.destroy(), 200); }, 20); },
    onData(sock, data) { sock._saw = (sock._saw ?? Buffer.alloc(0)); },
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const c = await wt(new Promise((k) => {
    let errs = [];
    ws.onerror = (e) => errs.push(e.constructor.name);
    ws.onclose = (e) => k([e, errs]);
  }), 3000, name);
  log(name, c[0].code, JSON.stringify(c[0].reason), c[0].wasClean, JSON.stringify(c[1]));
  s.close();
}
// permessage-deflate from the server, with context taken over.
{
  const deflate = zlib.createDeflateRaw();
  const compress = (str) => new Promise((resolve) => {
    const chunks = [];
    const onData = (c) => chunks.push(c);
    deflate.on("data", onData);
    deflate.write(str);
    deflate.flush(() => {
      deflate.removeListener("data", onData);
      resolve(Buffer.concat(chunks).subarray(0, -4));
    });
  });
  const p1 = await compress("Hello, ");
  const p23 = await compress("Hello, again!");
  const cut = 5;
  const [s, port] = await serve({
    extraHeaders: "Sec-WebSocket-Extensions: permessage-deflate\r\n",
    onOpen(sock) {
      setTimeout(() => {
        sock.write(frame(1, p1, true, true));
        sock.write(frame(1, p23.subarray(0, cut), false, true));
        sock.write(frame(0, p23.subarray(cut), true, false));
      }, 20);
    },
    onData() {},
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  const c = await wt(new Promise((k) => {
    const msgs = [];
    ws.onmessage = (e) => { msgs.push(e.data); if (msgs.length === 2) { ws.close(); k(msgs); } };
    ws.onerror = (e) => k(["err", e.constructor.name]);
    ws.onclose = () => {};
  }), 4000, "deflate");
  log("deflate", JSON.stringify(c), "ext", JSON.stringify(ws.extensions));
  s.close();
}
// Protocols and headers the client sends.
{
  let head = "";
  const [s, port] = await serve({
    onHead(q) { head = JSON.stringify([q.url, q.headers["sec-websocket-protocol"], q.headers["x-a"], q.headers["cookie"]]); },
    onOpen(sock) { setTimeout(() => sock.destroy(), 100); },
    onData() {},
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/p`, { protocols: ["p1", "p2"], headers: { "x-a": "1", cookie: "c=v" } });
  ws.onerror = () => {};
  await wt(new Promise((k) => { ws.onclose = k; }), 3000, "head");
  log("head", head);
  s.close();
}
// bufferedAmount and binary sends.
{
  const [s, port] = await serve({
    onOpen() {},
    onData(sock, data) {
      const frames = readClient(data);
      if (frames.some(([f, o]) => o === 8)) setTimeout(() => sock.destroy(), 30);
    },
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`);
  await wt(new Promise((k) => { ws.onopen = k; }), 3000, "buf-open");
  ws.send("hi");
  ws.send(new Uint8Array([1, 2]).buffer);
  ws.send(new Uint8Array([3]));
  ws.send(new DataView(new Uint8Array([4]).buffer));
  ws.send(new Blob(["blob!"]));
  await new Promise((k) => setTimeout(k, 300));
  log("buffered", ws.bufferedAmount);
  ws.onclose = () => {};
  ws.close();
  s.close();
}
// wss against a server nobody trusts: the same failure on both.
{
  const key = read("key"), cert = read("cert");
  const s = https.createServer({ key, cert });
  s.on("upgrade", (q, sock) => { sock.write("HTTP/1.1 101 x\r\n\r\n"); sock.destroy(); });
  await new Promise((k) => s.listen(0, k));
  const ws = new WebSocket(`wss://localhost:${s.address().port}/`);
  const c = await wt(new Promise((k) => {
    let errs = [];
    ws.onerror = (e) => errs.push(e.constructor.name + "|" + e.message);
    ws.onclose = (e) => k([e, errs]);
  }), 5000, "wss");
  log("wss", c[0].code, JSON.stringify(c[0].reason), c[0].wasClean, JSON.stringify(c[1]));
  s.close();
}
// An IPv6 address loses its brackets on the way to the socket, and a message comes in many pieces.
{
  let host;
  const big = Buffer.alloc(300_000, 7);
  const s = http.createServer();
  s.on("upgrade", async (q, sock) => {
    host = q.headers.host.replace(/\d+$/, "PORT");
    const { createHash } = await import("node:crypto");
    const digest = createHash("sha1").update(q.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
    sock.setNoDelay();
    sock.write(`HTTP/1.1 101 x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${digest}\r\n\r\n`);
    const all = Buffer.concat([frame(2, big), frame(1, "after")]);
    for (let i = 0; i < all.length; i += 30_011) {
      sock.write(all.subarray(i, i + 30_011));
      await new Promise((k) => setTimeout(k, 2));
    }
  });
  await new Promise((k) => s.listen(0, "::1", k));
  const ws = new WebSocket(`ws://[::1]:${s.address().port}/`);
  ws.binaryType = "arraybuffer";
  const got = [];
  await wt(new Promise((k) => {
    ws.onerror = k;
    ws.onmessage = (e) => { got.push(typeof e.data === "string" ? e.data : Buffer.from(e.data).equals(big)); if (got.length === 2) k(); };
  }), 5000, "v6");
  log("v6", host, JSON.stringify(got));
  s.close();
}
process.exit(0);
