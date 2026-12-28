// What a program does in a terminal, see terminal.py, which it asks for keys.
const fs = require("fs"), readline = require("readline"), tty = require("tty"), { Stream } = require("stream");
const { stdin, stdout, stderr } = process;
const heard = (from, event) => new Promise((resolve) => from.once(event, (...given) => resolve(given)));
const say = (...what) => console.log(...what);
const ask = (what) => { fs.writeSync(3, what + "\n"); const into = Buffer.alloc(200); return into.toString("utf8", 0, fs.readSync(3, into)); };
const type = (keys) => ask("type " + JSON.stringify(keys));

setInterval(() => {}, 1000); // Listening for a signal keeps no process.
(async () => {
  for (const one of [stdin, stdout, stderr]) say(one.constructor.name, one.fd, one.isTTY, one.columns, one.rows, one._type, one.isRaw);
  say(stdin instanceof tty.ReadStream, stdout instanceof tty.WriteStream, tty.isatty(2), stdout.getWindowSize(), stdout.hasColors(2, {}));
  for (const make of [() => new tty.WriteStream(-1), () => new tty.ReadStream(1.5)]) try { make(); } catch (e) { say(e.name, e.code, e.message); }

  say(ask("mode")); say(stdin.setRawMode(true) === stdin, stdin.isRaw, ask("mode"));
  stdin.setEncoding("utf8"); type("\x03a"); say(JSON.stringify(await heard(stdin, "data")));
  stdin.setRawMode(false); stdin.pause(); say(stdin.isRaw, ask("mode"));
  ask("size 40"); await heard(stdout, "resize"); say(stdout.columns, stdout.getWindowSize());
  ask("size 30"); await heard(stdout, "resize");
  stdout.cursorTo(3); stdout.moveCursor(2, -1); stdout.clearLine(1); stdout.clearScreenDown(() => {}); say();

  // One question after another, each through a stream of its own that ends, as libraries for prompts have it.
  const question = (query, keys, options = {}) => new Promise((resolve) => {
    const output = new Stream(); output.writable = true;
    for (const name of ["isTTY", "columns", "rows"]) Object.defineProperty(output, name, { get: () => stdout[name] });
    output.write = (text) => { output.emit("data", text); return true; }; output.end = () => { output.emit("end"); };
    output.pipe(stdout);
    const rl = readline.createInterface({ input: stdin, output, terminal: true, history: ["older", "newer"], ...options });
    const done = (...what) => { rl.close(); output.end(); resolve(what); };
    rl.on("SIGINT", () => done("interrupted", rl.line, rl.cursor, rl.getCursorPos()));
    rl.question(query, (line) => done(line, rl.getCursorPos())); type(keys);
  });
  for (const [query, keys] of [
    ["name ", "hono\r"], ["arrows ", "abc\x1b[D\x1b[DX\x1b[C\x1b[CY\r"], ["delete ", "abcd\x7f\x1b[D\x1b[3~\x01>\x05<\r"], ["words ", "one two three\x17\x1bb\x1bfx\r"],
    ["left of it ", "one two\x1b[D\x15y\x0b\r"], ["history ", "\x1b[A\x1b[A\x1b[B!\r"], ["wide ", "zażółć 日本語🎉\x1b[D\x1b[D.\x7f\r"],
    ["longer than the line is wide ", "1234567890 1234567890 1234567890\x01ab\x1b[C\x05cd\r"], ["to the edge: ", "12345678901234567\r"],
    ["over the edge: ", "12345678901234567890\x1b[D\x1b[D\x1b[D\x1b[D\x1b[D\x1b[D\x1b[D\r"], ["two\nrows ", "abc\x01x\r"],
    ["clear ", "abc\x0cd\r"], ["pick ", "abc\x02\x02\x06d\r"], ["stop ", "ab\x03"], ["others ", "\x1bOH\x1b[1;5Cq\r"],
  ]) say(await question(query, keys));
  say(await question("complete ", "a\t\tl\t\r", { completer: (line) => [["alpha", "alto", "alabaster", "alps", "", "also", "beta"].filter((one) => !one || one.startsWith(line)), line] }));

  const rl = readline.createInterface({ input: stdin, output: stdout, prompt: "> " });
  rl.prompt(); ask("size 24"); await heard(stdout, "resize"); rl.write("typed for you"); rl.write(null, { ctrl: true, name: "u" });
  ask("stop"); await heard(rl, "SIGCONT"); say("goes on", ask("mode"));
  stdin.setRawMode(true); say(ask("mode")); process.exit(3);
})();
