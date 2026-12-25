// `fetch` with a server beside it, and the classes around it.
import http from "node:http"; import * as zlib from "node:zlib";
const log = (...a) => console.log(...a);
const s = http.createServer(async (q, r) => {
  const u = new URL(q.url, "http://x");
  if (u.pathname === "/json") { r.setHeader("content-type", "application/json"); r.setHeader("set-cookie", ["a=1", "b=2"]); return r.end('{"a":[1,2]}'); }
  if (u.pathname === "/gz") { r.setHeader("content-encoding", "gzip"); return r.end(zlib.gzipSync("packed ".repeat(1000))); }
  if (u.pathname === "/go") { r.statusCode = 302; r.setHeader("location", "/echo?x"); return r.end("x"); }
  if (u.pathname === "/loop") { r.statusCode = 302; r.setHeader("location", "/loop"); return r.end(); }
  if (u.pathname === "/big") { for (let i = 0; i < 50; i++) if (!r.write(Buffer.alloc(100000, 97))) await new Promise((k) => r.once("drain", k)); return r.end(); }
  if (u.pathname === "/slow") return;
  if (u.pathname === "/cut") { r.setHeader("content-length", 100); r.write("part"); return setTimeout(() => r.destroy(), 20); }
  const p = []; for await (const c of q) p.push(c);
  r.end(JSON.stringify([q.method, q.url, q.headers["content-type"]?.split("=")[0], q.headers["transfer-encoding"], Buffer.concat(p).toString().replace(/-+[a-z]+-[a-z0-9-]+/g, "BOUNDARY")]));
});
s.listen(0, async () => {
  const b = "http://127.0.0.1:" + s.address().port;
  const t = async (n, f) => { try { log(n, await f()); } catch (e) { log(n, "threw", e.name, n.startsWith("abort") || e.message, n === "cut" || e.cause?.message); } };
  await t("json", async () => { const r = await fetch(b + "/json"); return [r.status, r.ok, r.type, r.url === b + "/json", r.headers.getSetCookie(), r.bodyUsed, await r.json(), r.bodyUsed]; });
  await t("twice", async () => { const r = await fetch(b + "/json"); await r.text(); return r.text(); });
  await t("post", async () => (await fetch(b + "/e", { method: "post", body: "hé" })).json());
  await t("form", async () => { const f = new FormData(); f.append("a", "1"); f.append("f", new Blob(["xyz"], { type: "text/x" }), "n.txt"); return (await fetch(b + "/e", { method: "POST", body: f })).json(); });
  await t("params", async () => (await fetch(b + "/e", { method: "POST", body: new URLSearchParams({ a: "b c" }) })).json());
  await t("stream", async () => (await fetch(b + "/e", { method: "POST", duplex: "half", body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode("st")); c.enqueue(new TextEncoder().encode("ream")); c.close(); } }) })).json());
  await t("gzip", async () => (await (await fetch(b + "/gz")).text()).length);
  await t("go", async () => { const r = await fetch(b + "/go", { method: "POST", body: "b" }); return [r.redirected, r.url.endsWith("/echo?x"), await r.json()]; });
  await t("manual", async () => { const r = await fetch(b + "/go", { redirect: "manual" }); return [r.status, r.headers.get("location"), r.type]; });
  await t("error", async () => fetch(b + "/go", { redirect: "error" }));
  await t("loop", async () => fetch(b + "/loop"));
  await t("big", async () => { let n = 0; for await (const c of (await fetch(b + "/big")).body) n += c.length; return n; });
  await t("big2", async () => (await (await fetch(b + "/big")).arrayBuffer()).byteLength);
  await t("abort", async () => fetch(b + "/slow", { signal: AbortSignal.timeout(30) }));
  await t("abort2", async () => { const c = new AbortController(); setTimeout(() => c.abort(), 20); return fetch(new Request(b + "/slow", c)); });
  await t("cut", async () => (await fetch(b + "/cut")).text());
  await t("refused", async () => fetch("http://127.0.0.1:1/"));
  await t("closed", async () => { const other = http.createServer(); await new Promise((k) => other.listen(0, k)); const { port } = other.address(); await new Promise((k) => other.close(k)); return fetch("http://127.0.0.1:" + port).catch((e) => e.cause.code); });
  await t("url", async () => fetch("/nope"));
  await t("data", async () => { const r = await fetch("data:text/html;base64,PGI+"); return [r.headers.get("content-type"), await r.text()]; });
  await t("clone", async () => { const r = await fetch(b + "/json"); const c = r.clone(); return [await r.text(), await c.text()]; });
  await t("static", async () => { const r = Response.json({ a: 1 }, { status: 201 }); return [r.status, r.headers.get("content-type"), await r.text(), Response.redirect("http://a/b").status, Response.error().type]; });
  await t("fixed", async () => { const r = await fetch(b + "/json"); r.headers.set("a", "b"); });
  await t("formData", async () => { const f = new FormData(); f.append("a", "1"); f.append("a", "2\n"); f.append("f", new File(["xyz"], "q\"x.txt", { type: "text/x" })); const g = await new Response(f).formData(); return [[...g.keys()], g.getAll("a"), g.get("f").name, g.get("f").type, await g.get("f").text()]; });
  await t("badbody", async () => new Request(b, { body: "x" }));
  await t("status", async () => new Response("x", { status: 100 }));
  await t("req", async () => { const r = new Request(b + "/e#h", { method: "PATCH", headers: [["A", "1"], ["a", "2"]], body: "q" }); return [r.method, r.url.slice(-4), r.headers.get("a"), r.mode, r.credentials, r.cache, r.redirect, r.referrer, r.duplex, r.keepalive, r.signal.aborted, await r.text()]; });
  await t("unread", async () => (await fetch(b + "/json")).status);
  s.close(); s.closeAllConnections();
});
