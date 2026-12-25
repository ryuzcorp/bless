import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const made = JSON.parse(readFileSync(0, "utf8")).map((source) => {
  try { return { code: stripTypeScriptTypes(source, { mode: "transform" }) }; } catch ({ message }) { return { message: message.replace(/ \(file\.ts:.*$/, "") }; }
});
process.stdout.write(JSON.stringify(made));
