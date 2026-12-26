export function hashBytes(bytes) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function makeItems(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({ key: `k_${(i * 17) % count}`, score: (i * 97 + 13) % 1000, idx: i });
  }
  return out;
}
