// JSON serialization, classes with methods, Maps, Sets, and object manipulation.
class RecordBase {
  constructor(id, kind) {
    this.id = id;
    this.kind = kind;
    this.updatedAt = 0;
  }
  tag() {
    return `${this.kind}:${this.id}`;
  }
}

class Session extends RecordBase {
  constructor(id, user, roles) {
    super(id, "session");
    this.user = user;
    this.roles = roles;
    this.meta = { active: true, score: (id * 37) % 100, note: `user-${user}-"ok"` };
  }
  get summary() {
    return { tag: this.tag(), user: this.user, count: this.roles.length, meta: this.meta };
  }
  touch(n) {
    this.updatedAt += n;
    this.meta.score = (this.meta.score + n) % 1000;
  }
}

const sessions = new Map();
const seen = new Set();
const roleList = ["read", "write", "admin"];

for (let i = 0; i < 600; i++) {
  const s = new Session(i, `acct_${i % 40}`, roleList.slice(0, (i % 3) + 1));
  s.touch(i);
  sessions.set(s.tag(), s);
  seen.add(s.user);
}

let total = 0;
const payload = [];
for (const [key, s] of sessions) {
  if (key.endsWith("0") || s.meta.score > 500) {
    payload.push(s.summary);
  }
  total += s.updatedAt;
}

let roundTripLen = 0;
for (let r = 0; r < 400; r++) {
  const text = JSON.stringify({ ok: true, users: seen.size, items: payload });
  const parsed = JSON.parse(text);
  const rebuilt = Object.fromEntries(parsed.items.map((x) => [x.tag, { ...x, v: r }]));
  roundTripLen += Object.keys(rebuilt).length + text.length;
}

if (roundTripLen === 0 || total === 0) throw new Error("unexpected result");
