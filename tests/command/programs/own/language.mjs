// What the language and `Intl` do, one check after another: each answers `true`. Node ends its own process over one, and never ends another.
const parts = ["arrays", "callbacks", "classes", "intl", "proxies", "symbols", "syntax", "unicode", "values"];
for (const part of parts) {
  const { checks } = await import(`./language/${part}.mjs`);
  for (const [name, check] of Object.entries(checks)) {
    let answer;
    try { answer = await check(); } catch (error) { answer = `${error}`; }
    if (answer !== true) console.log(part, name, answer);
  }
}
console.log("done");
