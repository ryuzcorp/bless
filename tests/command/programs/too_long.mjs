// What is longer than a string may be has to say so soon, whatever makes it.
const attempt = (name, run) => { const from = performance.now(); let answer; try { answer = typeof run(); } catch (error) { answer = `${error.name}: ${error.message}`; } console.log(name, answer, performance.now() - from < 5000); };
const bytes = new Uint8Array(1e7), filler = "x".repeat(1e6);
attempt("typed join", () => bytes.join(filler));
attempt("typed default", () => String(new Uint8Array(2 ** 31)));
attempt("sparse", () => new Array(2 ** 32 - 1).join());
attempt("sparse, long separator", () => new Array(1e6).join(filler));
attempt("array", () => new Array(1e5).fill(1).join(filler));
attempt("array of long ones", () => new Array(1e4).fill(filler).join(""));
attempt("elements", () => new Array(1e4).fill(filler).toString());
attempt("concat", () => "".concat(...new Array(1000).fill(filler)));
attempt("replace", () => filler.replaceAll("x", filler));
attempt("template", () => { let text = filler; for (;;) text = `${text}${text}`; });
attempt("no separator", () => new Uint8Array(10).join(""));
