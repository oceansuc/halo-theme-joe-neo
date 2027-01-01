#!/usr/bin/env node
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const lockPath = path.join(scriptDir, "halo-vite-plugin-parser-adapter.lock.json");
const lock = JSON.parse(await readFile(lockPath, "utf8"));

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const pluginRootArg = args.find((arg) => !arg.startsWith("--"));
if (args.includes("--help") || !pluginRootArg) {
  console.log("Usage: node scripts/apply-halo-vite-plugin-parser-adapter.mjs <plugin-root> [--check]");
  console.log("--check verifies that the exact pinned adapter patch is already applied and makes no changes.");
  if (!pluginRootArg) process.exit(args.includes("--help") ? 0 : 2);
  process.exit(0);
}
if (args.some((arg) => arg.startsWith("--") && arg !== "--check" && arg !== "--help")) {
  throw new Error("Unknown option. Use --help for usage.");
}

const pluginRoot = path.resolve(pluginRootArg);
const plugin = lock.plugin;
const parserPath = path.join(pluginRoot, plugin.files.parser.path);
const generatorPath = path.join(pluginRoot, plugin.files.generator.path);
const packagePath = path.join(pluginRoot, "package.json");

const PARSER_BEGIN = "    // JOE_NEO_PARSER_ADAPTER_V2_BEGIN";
const PARSER_END = "    // JOE_NEO_PARSER_ADAPTER_V2_END";
const VOID_BEGIN = "      // JOE_NEO_VOID_ELEMENTS_ADAPTER_V2_BEGIN";
const VOID_END = "      // JOE_NEO_VOID_ELEMENTS_ADAPTER_V2_END";
const GENERATOR_BEGIN = "  // JOE_NEO_GENERATOR_ADAPTER_V2_BEGIN";
const GENERATOR_END = "  // JOE_NEO_GENERATOR_ADAPTER_V2_END";

const parserPatch = [
  PARSER_BEGIN,
  "    // Preserve HTML raw-text and RCDATA elements without parsing their contents as markup.",
  "    const activeElement = stack[stack.length - 1];",
  '    if (activeElement && ["script", "style", "textarea", "title", "xmp", "iframe", "noembed", "noframes", "noscript", "plaintext"].includes(activeElement.tagName)) {',
  '      const closePattern = new RegExp("</\\\\s*" + activeElement.tagName + "\\\\s*>", "i");',
  "      const closeMatch = closePattern.exec(input.slice(cursor));",
  "      if (!closeMatch) {",
  "        pushNode({",
  '          type: "text",',
  "          value: input.slice(cursor),",
  "          loc: createRange(input, cursor, input.length),",
  "        });",
  "        cursor = input.length;",
  "        break;",
  "      }",
  "      if (closeMatch.index > 0) {",
  "        const textEnd = cursor + closeMatch.index;",
  "        pushNode({",
  '          type: "text",',
  "          value: input.slice(cursor, textEnd),",
  "          loc: createRange(input, cursor, textEnd),",
  "        });",
  "        cursor = textEnd;",
  "        continue;",
  "      }",
  "    }",
  "",
  "    // Keep Thymeleaf comments opaque; their delimiters are not HTML tags.",
  '    if (input.startsWith("<#--", cursor)) {',
  '      const endIndex = input.indexOf("-->", cursor + 4);',
  "      const end = endIndex === -1 ? input.length : endIndex + 3;",
  "      pushNode({",
  '        type: "comment",',
  "        value: input.slice(cursor, end),",
  "        loc: createRange(input, cursor, end),",
  "      });",
  "      cursor = end;",
  "      continue;",
  "    }",
  "",
  "    // Keep XML processing instructions opaque rather than parsing them as elements.",
  '    if (input.startsWith("<?", cursor)) {',
  '      const endIndex = input.indexOf("?>", cursor + 2);',
  "      const end = endIndex === -1 ? input.length : endIndex + 2;",
  "      pushNode({",
  '        type: "text",',
  "        value: input.slice(cursor, end),",
  "        loc: createRange(input, cursor, end),",
  "      });",
  "      cursor = end;",
  "      continue;",
  "    }",
  PARSER_END,
].join("\n");

const voidPatch = [
  VOID_BEGIN,
  "      if (parsedTag.selfClosing || [",
  '        "area", "base", "br", "col", "embed", "hr", "img",',
  '        "input", "link", "meta", "param", "source", "track", "wbr",',
  "      ].includes(parsedTag.tagName)) {",
  VOID_END,
].join("\n");

const generatorPatch = [
  GENERATOR_BEGIN,
  "  if (node.selfClosing) {",
  "    return node.rawOpenTag;",
  "  }",
  "",
  "  if (node.rawCloseTag === null) {",
  '    return node.rawOpenTag + node.children.map((child) => generateNode(child)).join("");',
  "  }",
  GENERATOR_END,
].join("\n");

function count(source, value) {
  return source.split(value).length - 1;
}

function gitBlobSha1(source) {
  const bytes = Buffer.from(source, "utf8");
  return createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
}

function verifyExactPatch(source, begin, end, expectedBlock, label) {
  if (count(source, begin) !== 1 || count(source, end) !== 1) {
    throw new Error(label + " patch marker count is invalid.");
  }
  const start = source.indexOf(begin);
  const finish = source.indexOf(end) + end.length;
  if (start < 0 || finish < end.length || source.slice(start, finish) !== expectedBlock) {
    throw new Error(label + " patch body differs from the reviewed adapter implementation.");
  }
}

const packageJson = JSON.parse(await readFile(packagePath, "utf8"));
if (packageJson.name !== plugin.package || packageJson.version !== plugin.version) {
  throw new Error(
    "Unsupported package identity. Expected " + plugin.package + "@" + plugin.version +
    ", received " + String(packageJson.name) + "@" + String(packageJson.version) + ".",
  );
}

const actualCommit = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: pluginRoot,
  encoding: "utf8",
}).trim();
if (actualCommit !== plugin.commit) {
  throw new Error(
    "Unsupported plugin commit. Expected " + plugin.commit + ", received " + actualCommit + ".",
  );
}

const [parserSource, generatorSource] = await Promise.all([
  readFile(parserPath, "utf8"),
  readFile(generatorPath, "utf8"),
]);

const markerPairs = [
  [parserSource, PARSER_BEGIN, PARSER_END],
  [parserSource, VOID_BEGIN, VOID_END],
  [generatorSource, GENERATOR_BEGIN, GENERATOR_END],
];
const markerTotal = markerPairs.reduce(
  (sum, [source, begin, end]) => sum + count(source, begin) + count(source, end),
  0,
);

if (markerTotal > 0) {
  verifyExactPatch(parserSource, PARSER_BEGIN, PARSER_END, parserPatch, "Parser raw-text");
  verifyExactPatch(parserSource, VOID_BEGIN, VOID_END, voidPatch, "Parser void-element");
  verifyExactPatch(generatorSource, GENERATOR_BEGIN, GENERATOR_END, generatorPatch, "Generator");
  console.log("Verified the exact Joe Neo parser adapter V2 is already applied; no files changed.");
  process.exit(0);
}

if (checkOnly) {
  throw new Error("Adapter check failed: the pinned parser adapter V2 has not been applied.");
}

const actualParserBlob = gitBlobSha1(parserSource);
const actualGeneratorBlob = gitBlobSha1(generatorSource);
if (actualParserBlob !== plugin.files.parser.gitBlobSha1) {
  throw new Error(
    "Parser source fingerprint mismatch. Expected " + plugin.files.parser.gitBlobSha1 +
    ", received " + actualParserBlob + ". No files changed.",
  );
}
if (actualGeneratorBlob !== plugin.files.generator.gitBlobSha1) {
  throw new Error(
    "Generator source fingerprint mismatch. Expected " + plugin.files.generator.gitBlobSha1 +
    ", received " + actualGeneratorBlob + ". No files changed.",
  );
}

const parserAnchor = "  while (cursor < input.length) {\n";
const voidAnchor = "      if (parsedTag.selfClosing) {";
const generatorAnchor = [
  "  if (node.selfClosing || node.rawCloseTag === null) {",
  "    return node.rawOpenTag;",
  "  }",
].join("\n");

if (count(parserSource, parserAnchor) !== 1) {
  throw new Error("Parser main-loop anchor is not unique. No files changed.");
}
if (count(parserSource, voidAnchor) !== 1) {
  throw new Error("Parser open-tag branch anchor is not unique. No files changed.");
}
if (count(generatorSource, generatorAnchor) !== 1) {
  throw new Error("Generator EOF anchor is not unique. No files changed.");
}

const patchedParser = parserSource
  .replace(parserAnchor, parserAnchor + parserPatch + "\n")
  .replace(voidAnchor, voidPatch + "\n      if (parsedTag.selfClosing || [\n        \"area\", \"base\", \"br\", \"col\", \"embed\", \"hr\", \"img\",\n        \"input\", \"link\", \"meta\", \"param\", \"source\", \"track\", \"wbr\",\n      ].includes(parsedTag.tagName)) {");
const patchedGenerator = generatorSource.replace(generatorAnchor, generatorPatch);

verifyExactPatch(patchedParser, PARSER_BEGIN, PARSER_END, parserPatch, "Parser raw-text");
verifyExactPatch(patchedParser, VOID_BEGIN, VOID_END, voidPatch, "Parser void-element");
verifyExactPatch(patchedGenerator, GENERATOR_BEGIN, GENERATOR_END, generatorPatch, "Generator");

const suffix = ".joe-neo-adapter-" + process.pid + ".tmp";
const parserTemp = parserPath + suffix;
const generatorTemp = generatorPath + suffix;
const restoreTemp = parserPath + ".joe-neo-restore-" + process.pid + ".tmp";
let parserCommitted = false;

try {
  await writeFile(parserTemp, patchedParser, { encoding: "utf8", flag: "wx" });
  await writeFile(generatorTemp, patchedGenerator, { encoding: "utf8", flag: "wx" });
  await rename(parserTemp, parserPath);
  parserCommitted = true;
  await rename(generatorTemp, generatorPath);
} catch (error) {
  if (parserCommitted) {
    await writeFile(restoreTemp, parserSource, { encoding: "utf8", flag: "wx" });
    await rename(restoreTemp, parserPath);
  }
  throw error;
} finally {
  await Promise.all([
    rm(parserTemp, { force: true }),
    rm(generatorTemp, { force: true }),
    rm(restoreTemp, { force: true }),
  ]);
}

console.log(
  "Applied " + lock.adapter + "@" + lock.adapterVersion + " to " +
  plugin.package + "@" + plugin.version + " (" + plugin.commit + ").",
);
console.log("Changes are limited to the pinned parser and generator files.");
