// Compiles every program of a directory with TypeScript.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import ts from "typescript";

const directory = process.argv[2];
for (const name of readdirSync(directory, { recursive: true })) {
  if (!/\.tsx?$/.test(name)) continue;
  const file = `${directory}/${name}`, at = dirname(file);
  const { options } = ts.getParsedCommandLineOfConfigFile(`${at}/tsconfig.json`, { module: "esnext", target: "esnext", rewriteRelativeImportExtensions: true, noEmit: false }, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: console.error });
  writeFileSync(file.replace(/\.tsx?$/, ".js"), ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: options, fileName: file }).outputText);
}
