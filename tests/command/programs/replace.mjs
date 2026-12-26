// Whole ranges are copied at once, bytes where everything is ASCII: the cases at the borders of that.
const texts = ["", "a", "aaa", "abcabc", "xaéaéx", "a😀a", "\ud83da\ude00", "é".repeat(20) + "a" + "é".repeat(20), "abc".repeat(500)];
const seeks = ["", "a", "aa", "abc", "é", "😀", "\ud83d", "zz", "a".repeat(40)];
const places = ["", "b", "$", "$$", "[$&]", "$`|$'", "é", "aa", "\ude00", () => "f$&", "$1$<x>"];
let sum = 0;
const mix = (text) => { for (let i = 0; i < text.length; i++) sum = Math.imul(sum ^ text.charCodeAt(i), 16777619) >>> 0; };
for (const text of texts) for (const flat of [text, text.slice(0, 1) + text.slice(1), `_${text}_`.slice(1, -1)]) for (const seek of seeks) {
  for (const place of places) for (const made of [flat.replace(seek, place), flat.replaceAll(seek, place)]) { mix(made); sum += made.length + made.isWellFormed(); }
  for (let from = 0; from < Math.min(flat.length, 9); from++) mix(flat.slice(from, flat.length - from) + "|" + flat.substring(from, from + 3));
}
console.log(sum);
console.log("a-b-c".replace("-", "+"), "a-b-c".replaceAll("-", "+"), "aaaa".replaceAll("aa", "a"), "none".replaceAll("x", "y"), "é-é".replaceAll("-", "$"), "ab".replaceAll("", "·"));
let text = "The quick brown fox. ".repeat(3000), calls = 0;
for (let i = 0; i < 1000; i++) text = text.replace("fox", i % 2 ? "cat" : "fox");
console.log(text.length, text.indexOf("fox"), text.replaceAll("quick", () => String(calls++)).length, calls);
