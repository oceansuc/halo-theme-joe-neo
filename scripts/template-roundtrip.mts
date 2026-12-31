import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [sourceRoot, pluginRoot, outputRoot = "artifacts/template-roundtrip"] = process.argv.slice(2);
if (!sourceRoot || !pluginRoot) throw new Error("Usage: template-roundtrip.mts <source-repo> <plugin-repo> [output-dir]");
const templatesRoot = path.join(sourceRoot, "templates");
const { parseTemplate } = await import(pathToFileURL(path.join(pluginRoot, "src/template-compiler/parser.ts")).href);
const { generateTemplate } = await import(pathToFileURL(path.join(pluginRoot, "src/template-compiler/generator.ts")).href);
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && /\.html?$/i.test(entry.name)) files.push(full);
  }
}
await walk(templatesRoot);
files.sort();
await mkdir(path.join(outputRoot, "diffs"), { recursive: true });
const rows = [];
for (const file of files) {
  const input = await readFile(file, "utf8");
  const relative = path.relative(sourceRoot, file).split(path.sep).join("/");
  let output = "";
  let error = "";
  try { output = generateTemplate(parseTemplate(input)); }
  catch (e) { error = String(e?.stack || e); }
  const same = !error && input === output;
  rows.push({ file: relative, source_bytes: Buffer.byteLength(input), output_bytes: Buffer.byteLength(output), source_sha256: sha256(input), output_sha256: error ? "" : sha256(output), unchanged: same, error: error ? error.split("\n")[0] : "" });
  if (!same) {
    const safe = relative.replaceAll("/", "__");
    const sourceFile = path.join(outputRoot, "diffs", safe + ".source.html");
    await writeFile(sourceFile, input);
    if (!error) {
      const outputFile = path.join(outputRoot, "diffs", safe + ".roundtrip.html");
      await writeFile(outputFile, output);
      let diff = "";
      try { diff = execFileSync("diff", ["-u", "--label", relative + " (source)", "--label", relative + " (roundtrip)", sourceFile, outputFile], { encoding: "utf8" }); }
      catch (e) { diff = e.stdout || String(e); }
      await writeFile(path.join(outputRoot, "diffs", safe + ".diff"), diff);
    } else {
      await writeFile(path.join(outputRoot, "diffs", safe + ".error.txt"), error);
    }
  }
}
const changed = rows.filter(x => !x.unchanged);
const report = [
  "# Halo Vite plugin template round-trip report",
  "",
  "- Source repository: oceansuc/oceansuc-halo-theme-joe6",
  "- Source commit: b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61",
  "- Plugin repository: halo-sigs/vite-plugin-halo-theme",
  "- Plugin ref: v1.0.3",
  "- Method: parseTemplate(source) then generateTemplate(AST), without include/slot transformations.",
  "",
  "- HTML templates tested: " + rows.length,
  "- Byte-identical: " + (rows.length - changed.length),
  "- Changed or parser errors: " + changed.length,
  "",
  "| File | Source bytes | Output bytes | Identical | Source SHA-256 | Output SHA-256 | Error |",
  "|---|---:|---:|:---:|---|---|---|",
  ...rows.map(x => "| " + x.file + " | " + x.source_bytes + " | " + x.output_bytes + " | " + (x.unchanged ? "yes" : "NO") + " | " + x.source_sha256 + " | " + x.output_sha256 + " | " + x.error.replaceAll("|", "\\|") + " |"),
  "",
  changed.length ? "See diffs/ for source/output snapshots and unified diffs." : "All tested files were byte-identical after round-trip."
].join("\n");
await writeFile(path.join(outputRoot, "REPORT.md"), report + "\n");
await writeFile(path.join(outputRoot, "results.json"), JSON.stringify({ source_commit: "b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61", plugin_ref: "v1.0.3", tested: rows.length, unchanged: rows.length - changed.length, changed: changed.length, files: rows }, null, 2) + "\n");
console.log(report);
if (changed.length) process.exitCode = 1;
