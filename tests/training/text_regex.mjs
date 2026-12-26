// Strings, template literals, regular expressions, UTF-8 coding, and a little Intl.
const emailRe = /^([a-z0-9._%+-]+)@([a-z0-9.-]+\.[a-z]{2,})$/i;
const logRe = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})Z\s+\[(\w+)\]\s+(\S+)\s+status=(\d+)\s+ms=(\d+)$/;
const pathRe = /\/api\/v(\d+)\/objects\/([a-f0-9-]+)(?:\/(\w+))?/;

const enc = new TextEncoder();
const dec = new TextDecoder();
const dateFmt = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "2-digit", timeZone: "UTC" });
const numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const collator = new Intl.Collator("en");

const names = ["delta", "Alpha", "charlie", "bravo", "écho", "foxtrot"];
const lines = [];
for (let i = 0; i < 400; i++) {
  const level = i % 5 === 0 ? "WARN" : "INFO";
  const status = i % 7 === 0 ? 404 : 200;
  const id = `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
  lines.push(`2026-01-${String((i % 28) + 1).padStart(2, "0")}T12:${String(i % 60).padStart(2, "0")}:05Z [${level}] /api/v2/objects/${id}/state status=${status} ms=${i % 97}`);
}

let matches = 0;
let bytesTotal = 0;
for (let round = 0; round < 60; round++) {
  for (const line of lines) {
    const m = logRe.exec(line);
    if (!m) continue;
    const pm = pathRe.exec(m[4]);
    if (pm) matches += Number(pm[1]) + Number(m[5]);
    const replaced = line.replaceAll("INFO", "OK").split(" ").join("|");
    if (round === 0) {
      const b = enc.encode(replaced);
      bytesTotal += dec.decode(b).length;
    }
  }
  const email = `user.${round}@example-host.dev`;
  if (emailRe.test(email)) matches++;
}

const sortedNames = [...names].sort((a, b) => collator.compare(a, b));
const formatted = `${dateFmt.format(new Date("2026-06-15T00:00:00Z"))} ${numFmt.format(12345.678)} ${sortedNames.join(",")}`;
if (matches === 0 || bytesTotal === 0 || !formatted.includes("Alpha")) throw new Error("unexpected result");
