// Patterns that packages use, and that were refused or read wrongly once.
console.log([["\\1", "\u0001"], ["\\8", "8"], ["(a)\\2", "a\u0002"], ["\\11", "\t"], ["\\1(a)", "a"], ["\\377", "\xff"], ["\\400", " 0"]].map(([p, s]) => new RegExp(`^${p}$`).test(s)));
console.log(/[\uD800-\uFA6D]/u.test("豈"), /[\uD7B0-\uDFFF]/u.test("\uD7C6"), /[\uD800-\uDBFF][\uDC00-\uDFFF]/.test("😀"));
console.log(["😀", "👩‍👩‍👧", "🇵🇱", "1️⃣", "👍🏽", "1", "a", "#"].map((s) => /^\p{RGI_Emoji}$/v.test(s)));
console.log(new Function(`return ${Array(5000).fill("1").join("+")}`)());
