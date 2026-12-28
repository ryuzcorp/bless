// Transforms every file of TypeScript's tests that TypeScript can read, and prints those of which something else becomes
// than TypeScript makes, by its tokens. What TypeScript writes in another way (enums, namespaces) only has to be a program.
// `conformance.mjs CASES BLESS PART PARTS` does one part of the files, because TypeScript is large and slow.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";

const [directory, bless, part = 0, parts = 1] = process.argv.slice(2), { SyntaxKind } = ts;
const parse = (text) => ts.createSourceFile("a.js", text, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
const tokens = (text) => {
  const file = parse(text), out = [];
  const walk = (node) => {
    if (node.kind === SyntaxKind.ParenthesizedExpression) return walk(node.expression);
    if (node.kind === SyntaxKind.EmptyStatement || node.kind === SyntaxKind.SemicolonClassElement || node.kind >= SyntaxKind.FirstJSDocNode && node.kind <= SyntaxKind.LastJSDocNode) return;
    if (ts.isExportDeclaration(node) && !node.moduleSpecifier && node.exportClause?.elements?.length === 0) return;
    if (node.getChildCount(file) > 0) { for (const child of node.getChildren(file)) walk(child); return; }
    const token = node.getText(file);
    if (token !== "" && token !== ";" && token !== ",") out.push(ts.isStringLiteral(node) ? JSON.stringify(node.text) : ts.isNumericLiteral(node) ? String(Number(node.text)) : token);
  };
  walk(file);
  return out.join(" ");
};
const rewritten = /\benum\b|\b(?:namespace|module)\s+[\w.]+\s*\{|@\w|\bimport\s+(?:type\s+)?\w+\s*=|constructor\s*\([^)]*\b(?:public|private|protected|readonly|override)\b/;

const found = [];
const paths = readdirSync(directory, { recursive: true }).sort(), at = (n) => Math.floor(paths.length * n / parts);
for (const path of paths.slice(at(Number(part)), at(Number(part) + 1))) {
  if (!/\.tsx?$/.test(path) || path.endsWith(".d.ts")) continue;
  const text = readFileSync(`${directory}/${path}`, "utf8");
  // Some are several files, each behind a line with its name.
  const sections = text.split(/^\/\/\s*@filename:\s*(.*)$/im), files = sections.length === 1 ? [[path, text]] : [];
  for (let i = 1; i < sections.length; i += 2) files.push([sections[i].trim(), sections[i + 1]]);
  for (const [name, source] of files) {
    if (!/\.[mc]?ts$/.test(name) || /\.d\.[mc]?ts$/.test(name)) continue;
    const options = { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true, experimentalDecorators: true, isolatedModules: true };
    // These need a tsconfig.json that says so, or CommonJS.
    if (/^\s*(?:export\s*=|@\w)/m.test(source)) continue;
    let made;
    try { made = ts.transpileModule(source, { compilerOptions: options, reportDiagnostics: true, fileName: "a.ts" }); } catch { continue; }
    if (made.diagnostics.length > 0 || parse(made.outputText).parseDiagnostics.length > 0) continue;
    found.push({ file: files.length > 1 ? `${path}#${name}` : path, source: source.replace(/^\uFEFF/, ""), wanted: made.outputText });
  }
}

const { stdout } = spawnSync(bless, ["transform.mjs"], { input: JSON.stringify(found.map(({ source }) => source)), maxBuffer: 1 << 30 });
let differ = 0;
JSON.parse(stdout).forEach(({ code, message }, i) => {
  const { file, source, wanted } = found[i];
  const why = message ?? (parse(code).parseDiagnostics.length > 0 ? "is no program" : !rewritten.test(source) && tokens(code) !== tokens(wanted) ? "differs" : "");
  if (why === "") return;
  differ++;
  console.log(`${file}: ${why}`);
});
console.log(`${found.length - differ} of ${found.length} files as TypeScript has them`);
