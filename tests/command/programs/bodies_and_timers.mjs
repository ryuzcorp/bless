import http from "node:http";
import assert from "node:assert/strict";

const out = [];
const log = (...xs) => out.push(xs.map(x => typeof x === "string" ? x : JSON.stringify(x)).join(" "));

// 1. Timers: equal-time FIFO order, clearing front/middle/back, ref/unref/hasRef/refresh, setImmediate turn order
{
  const fired = [];
  const t1 = setTimeout(() => fired.push("a"), 20);
  const t2 = setTimeout(() => fired.push("b"), 20);
  const t3 = setTimeout(() => fired.push("c"), 20);
  const t4 = setTimeout(() => fired.push("d"), 20);
  clearTimeout(t2);
  clearTimeout(t4);
  const t5 = setTimeout(() => fired.push("e"), 20);
  const t6 = setTimeout(() => fired.push("f"), 5000);
  t6.unref();
  log("hasRef:", t6.hasRef(), t6.ref().hasRef(), t6.unref().hasRef());
  clearTimeout(t6);
  const waitTimers = new Promise(r => setTimeout(r, 60));

  const imm = [];
  await new Promise(r => {
    setImmediate(() => {
      imm.push(1);
      setImmediate(() => { imm.push(3); r(); });
    });
    setImmediate(() => imm.push(2));
  });
  await waitTimers;
  log("timers:", fired, "imm:", imm);
  clearTimeout(t1); clearTimeout(t3); clearTimeout(t5);
}

// 2. Lazy Headers + string body on Response, Request, Response.json
{
  const r1 = new Response("hello");
  const r2 = r1.clone();
  r1.headers.set("content-type", "text/custom");
  log("r-clone-before:", r1.headers.get("content-type"), r2.headers.get("content-type"), await r1.text(), await r2.text());

  const r3 = new Response("world");
  r3.headers.set("x-a", "1");
  const r4 = r3.clone();
  r3.headers.set("x-a", "2");
  log("r-clone-after:", r3.headers.get("x-a"), r4.headers.get("x-a"), await r3.text(), await r4.text());

  const r5 = new Response("abc");
  log("used:", r5.bodyUsed, await r5.text(), r5.bodyUsed);
  log("re-read:", await r5.text().catch(e => e.name));
  log("clone-used:", (() => { try { r5.clone(); return "OK"; } catch (e) { return e.name; } })());
  log("body-after-read:", r5.body !== null);

  const r6 = new Response("xyz");
  const r6s = r6.body;
  log("body-before-read:", r6s !== null, await r6.text().catch(e => e.name));
  log("body-locked:", (() => { try { r6s.getReader(); return "OK"; } catch (e) { return e.name; } })());
  const r7 = new Response("xyz");
  const r7r = r7.body.getReader();
  const r7c = await r7r.read();
  log("body-read:", new TextDecoder().decode(r7c.value), (await r7r.read()).done);

  log("surrogates:", await new Response("\uD800").text(), await new Response("\uDC00").text(), [...await new Response("\uD800").bytes()], await new Response("😀").text(), await new Response("café").text());
  log("bom:", JSON.stringify(await new Response("\uFEFFhi").text()), await new Response('\uFEFF{"a":1}').json());
  log("json-ok:", await Response.json({ a: 1 }).json(), Response.json({ a: 1 }).headers.get("content-type"));
  log("json-bad:", await new Response("{bad").json().catch(e => e.name));
  log("bytes-ab-blob:", [...await new Response("hi").bytes()], (await new Response("hi").arrayBuffer()).byteLength, (await new Response("hi").blob()).type);
  log("err-resp:", (() => { try { Response.error().headers.set("a", "b"); return "OK"; } catch (e) { return e.name; } })());
  log("redir-resp:", Response.redirect("http://a/", 307).headers.get("location"), (() => { try { Response.redirect("http://a/", 307).headers.set("a", "b"); return "OK"; } catch (e) { return e.name; } })());

  const req1 = new Request("http://x/", { method: "POST", body: "hi" });
  const req2 = new Request(req1);
  log("req-copy:", req1.bodyUsed, req2.bodyUsed, req2.headers.get("content-type"), await req2.text());
  const req3 = new Request("http://x/", { method: "POST", body: "hi" });
  const req4 = new Request(req3, { headers: { "x-k": "v" } });
  log("req-hdr-override:", req3.bodyUsed, req4.headers.get("content-type"), req4.headers.get("x-k"), await req4.text());
}

// 3. Stream collection (queued chunks, pull timing/count, errors, non-Uint8Array)
{
  const s1 = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array([1, 2]));
      c.enqueue(new Uint8Array([3, 4]));
      c.enqueue(new Uint8Array([5]));
      c.close();
    },
  });
  await Promise.resolve(); // let start settle so RCTRL_STARTED is true
  log("stream-queued:", [...new Uint8Array(await new Response(s1).arrayBuffer())]);

  let pulls = 0;
  const s2 = new ReadableStream({
    pull(c) {
      pulls++;
      if (pulls <= 3) c.enqueue(new Uint8Array([pulls]));
      else c.close();
    },
  });
  log("stream-pull:", [...new Uint8Array(await new Response(s2).arrayBuffer())], pulls);

  const s3 = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array([1]));
      c.error(new Error("boom"));
    },
  });
  await Promise.resolve();
  log("stream-err:", await new Response(s3).arrayBuffer().catch(e => e.message));

  const s4 = new ReadableStream({
    start(c) { c.enqueue("not-bytes"); },
  });
  await Promise.resolve();
  log("stream-bad-chunk:", await new Response(s4).arrayBuffer().catch(e => e.name));
}

// 4. HTTP lazy rawHeaders / headers + fetch
{
  const srv = http.createServer((req, res) => {
    if (req.url === "/unread") {
      res.end("ok");
      return;
    }
    if (req.url === "/raw-first") {
      const idx = req.rawHeaders.findIndex(x => x.toLowerCase() === "x-test");
      res.end(req.rawHeaders[idx + 1] + ":" + req.headers["x-test"]);
      return;
    }
    if (req.url === "/mutate-raw") {
      res.end(req.rawHeaders.length >= 2 ? "ok" : "bad");
      return;
    }
    if (req.url === "/redir") {
      res.statusCode = 302;
      res.setHeader("location", "/target");
      res.end();
      return;
    }
    res.setHeader("x-dup", ["1", "2"]);
    res.setHeader("content-type", "text/plain");
    res.end("hi:" + (req.headers["x-send"] ?? "") + ":" + (req.headers["x-body"] ?? ""));
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + srv.address().port;

  const t1 = await (await fetch(base + "/unread")).text();
  const r2 = await fetch(base + "/target", { headers: { "x-send": "ok" } });
  const t2 = await r2.text();
  const r3 = await fetch(base + "/redir");
  const t3 = await r3.text();
  const t4 = await (await fetch(base + "/raw-first", { headers: { "x-test": "abc" } })).text();
  const t5 = await (await fetch(base + "/mutate-raw")).text();
  const r6 = await fetch(base + "/target", { method: "POST", body: "body" });
  const t6 = await r6.text();
  srv.close();
  log("http-fetch:", t1, t2, r2.headers.get("x-dup"), r3.redirected, t3, t4, t5, t6);
}

// 5. Request init option validation (~10 values per option)
{
  const opts = {
    mode: ["cors", "no-cors", "same-origin", "navigate", "websocket", "manual", "default", "", "CORS", "bogus", undefined, null, 123],
    credentials: ["omit", "same-origin", "include", "cors", "default", "", "OMIT", "bogus", undefined, null, 123],
    cache: ["default", "no-store", "reload", "no-cache", "force-cache", "only-if-cached", "", "DEFAULT", "bogus", undefined, null, 123],
    redirect: ["follow", "error", "manual", "default", "", "FOLLOW", "bogus", undefined, null, 123],
    referrerPolicy: ["", "no-referrer", "no-referrer-when-downgrade", "same-origin", "origin", "strict-origin", "origin-when-cross-origin", "strict-origin-when-cross-origin", "unsafe-url", "bogus", "ORIGIN", "none", undefined, null, 123],
    priority: ["high", "low", "auto", "medium", "", "HIGH", "bogus", undefined, null, 123],
    duplex: ["half", "full", "", "HALF", "bogus", undefined, null, 123],
  };
  for (const [k, vals] of Object.entries(opts)) {
    const res = vals.map(v => {
      try { const r = new Request("http://foo/", { [k]: v }); return `${v === undefined ? "undef" : JSON.stringify(v)}=${r[k] === undefined ? "undef" : r[k]}`; }
      catch (e) { return `${v === undefined ? "undef" : JSON.stringify(v)}=${e.name}`; }
    });
    log("opt-" + k + ":", res.join("|"));
  }
  const same = new Request("http://foo/", { mode: "same-origin" });
  const cors = new Request("http://foo/", { mode: "cors" });
  const cached = new Request("http://foo/", { mode: "same-origin", cache: "only-if-cached" });
  const combo = (fn) => { try { const r = fn(); return `${r.mode}/${r.cache}`; } catch (e) { return e.name; } };
  log("opt-oic:",
    combo(() => new Request("http://foo/", { cache: "only-if-cached" })),
    combo(() => new Request("http://foo/", { cache: "only-if-cached", mode: "same-origin" })),
    combo(() => new Request(same, { cache: "only-if-cached" })),
    combo(() => new Request(cors, { cache: "only-if-cached" })),
    combo(() => new Request(cached, { mode: "cors" })),
  );
}

console.log(out.join("\n"));
