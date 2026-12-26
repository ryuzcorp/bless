// Without `u` a regular expression goes by code units, and with it by characters; halves of pairs are kept either way.
const show = (...a) => console.log(JSON.stringify(a, (k, v) => v === undefined ? "undefined" : v));
const all = (re, text) => { re.lastIndex = 1; const m = re.exec(text); return [m && [...m], m?.index, re.lastIndex, text.replace(re, "<$&>"), text.split(re), text.search(re)]; };

for (const flags of ["", "g", "y", "d", "i", "u", "gu", "yu", "v", "gv"]) {
  show(flags);
  for (const source of ["^.$", "^..$", ".", "[^a]", "\\ud83d", "\\ude00", "(\\ud83d)(\\ude00)?", "[\\ud800-\\udbff][\\udc00-\\udfff]", "[\\ud800-\\udfff]", "[\\0-\\uffff]",
    "[\\ud800-\\ufa6d]+", "[a-\\udbff]", "😀", "😀{2}", "[😀]", "[^😀]+", "\\W\\D\\S", "[\\w\\ude00]", "(?:)", "(?<half>\\ud83d)", "\\ud83d(?=\\ude00)", "(?<!\\ud83d)\\ude00"])
    for (const text of ["😀", "a😀😀b", "\ude00\ud83d", "x\ud83d", "é漢", "a"]) try { show(source, text, all(new RegExp(source, flags), text)); } catch (e) { show(source, e.name); }
}
for (const source of ["[😀-😎]", "[\\ue000-😀]", "[\\udfff-\\ud800]", "\\u{1f600}", "[\\01]", "[\\u{1f600}-\\u{1f64f}]", "[\\s\\w]", "[\\s--\\n]", "[^\\S\\ud83d]", "[\\p{L}\\ud83d]"])
  for (const flags of ["", "u", "v"]) try { show(source, flags, "1 \u{1f601}u漢\n\ud83d".match(new RegExp(source, flags + "g"))); } catch (e) { show(source, flags, e.name); }

// A pattern with half a pair written as it is, and one that begins a pair with an escape.
show(all(new RegExp("[\ude00]"), "a\ude00"), all(new RegExp("\\\ud83d"), "😀"), all(new RegExp("\\ud83d\ude00", "u"), "😀\ud83d"), all(/\😀/, "😀😀"));
// Each match goes on where the last one ended, by its own count.
const text = "😀é😀".repeat(3), unit = /./g, char = /./gu;
for (let i = 0; i < 5; i++) show(unit.exec(text)[0], unit.lastIndex, char.exec(text)[0], char.lastIndex);
show([..."a😀b".matchAll(/(?:)/g)].map((m) => m.index), [..."a😀b".matchAll(/(?:)/gu)].map((m) => m.index), "a😀b".replace(/(?:)/gu, "-"), "a😀b".replace(/(?:)/g, "$`"), "a😀b".split(""));
show("😀".repeat(3).replace(/\ude00/g, "x"), "😀 \ud83d".replace(/\s/g, "🎉"), "😀 b".replace(/b/, () => "\ude00"), "😀,b\ud83d,".split(/,/), "😀,b".split(/(,)/));
