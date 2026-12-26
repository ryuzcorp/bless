// URL, Headers, crypto.subtle.digest, and loopback HTTP requests.
import http from "node:http";

const enc = new TextEncoder();

for (let i = 0; i < 6000; i++) {
  const u = new URL(`https://obj.example.test/v1/rooms/${i}?tab=state&limit=${i % 50}`);
  u.searchParams.set("cursor", `c_${i}`);
  const h = new Headers({ "Content-Type": "application/json", "X-Room-Id": String(i) });
  h.append("X-Tag", "durable");
  if (!h.has("content-type") || u.searchParams.get("limit") === null) throw new Error("bad url/headers");
}

let digestSum = 0;
for (let i = 0; i < 400; i++) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(`payload-${i}-${btoa("token:" + i)}`));
  const view = new Uint8Array(buf);
  digestSum += view[0] + view[31];
}
const decoded = atob(btoa("hello-durable-object"));
if (decoded !== "hello-durable-object" || crypto.randomUUID().length !== 36 || digestSum === 0) {
  throw new Error("bad crypto");
}

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const url = new URL(req.url, "http://127.0.0.1");
    const body = Buffer.concat(chunks).toString("utf8");
    const out = JSON.stringify({ method: req.method, path: url.pathname, q: url.searchParams.get("k"), echo: body });
    res.writeHead(200, { "Content-Type": "application/json", "X-Handled": "1" });
    res.end(out);
  });
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
try {
  const { port } = server.address();
  for (let i = 0; i < 120; i++) {
    const r1 = await fetch(`http://127.0.0.1:${port}/get?k=${i}`, { headers: { "X-Req": String(i) } });
    const j1 = await r1.json();
    if (j1.q !== String(i) || r1.headers.get("x-handled") !== "1") throw new Error("bad get");

    const r2 = await fetch(`http://127.0.0.1:${port}/post?k=ok`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ n: i, ok: true }),
    });
    const j2 = await r2.json();
    if (j2.method !== "POST" || !j2.echo.includes(`"n":${i}`)) throw new Error("bad post");
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}
