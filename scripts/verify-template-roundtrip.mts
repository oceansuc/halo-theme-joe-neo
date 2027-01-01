import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [sourceRootArg, pluginRootArg, outputDirArg = "artifacts/parser-roundtrip"] = process.argv.slice(2);
if (!sourceRootArg || !pluginRootArg) {
  throw new Error("Usage: tsx scripts/verify-template-roundtrip.mts <source-root> <plugin-root> [output-dir]");
}

const sourceRoot = path.resolve(sourceRootArg);
const pluginRoot = path.resolve(pluginRootArg);
const templatesRoot = path.join(sourceRoot, "templates");
const outputDir = path.resolve(outputDirArg);
const { parseTemplate } = await import(pathToFileURL(path.join(pluginRoot, "src/template-compiler/parser.ts")).href);
const { generateTemplate } = await import(pathToFileURL(path.join(pluginRoot, "src/template-compiler/generator.ts")).href);

const sha256 = (value: Buffer) => createHash("sha256").update(value).digest("hex");
const files: string[] = [];

async function walk(directory: string) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (entry.isFile() && (entry.name.endsWith(".html") || entry.name.endsWith(".htm"))) files.push(fullPath);
  }
}

await walk(templatesRoot);
files.sort();
if (files.length === 0) throw new Error("No HTML templates found under " + templatesRoot);

const rows: Array<Record<string, unknown>> = [];
for (const file of files) {
  const input = await readFile(file);
  const source = input.toString("utf8");
  const output = Buffer.from(generateTemplate(parseTemplate(source)), "utf8");
  const same = input.equals(output);
  rows.push({
    file: path.relative(sourceRoot, file).split(path.sep).join("/"),
    sourceBytes: input.length,
    outputBytes: output.length,
    sourceSha256: sha256(input),
    outputSha256: sha256(output),
    identical: same,
  });
}

const changed = rows.filter((row) => row.identical !== true);
const report = {
  sourceRoot,
  templatesRoot,
  tested: rows.length,
  identical: rows.length - changed.length,
  changed: changed.length,
  files: rows,
};
await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, "roundtrip-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ tested: report.tested, identical: report.identical, changed: report.changed }, null, 2));
if (changed.length) {
  console.error("Non-identical templates:");
  for (const row of changed) console.error("- " + String(row.file));
  process.exitCode = 1;
}
