import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const pluginRoot = process.argv[2];
if (!pluginRoot) {
  throw new Error("Usage: node scripts/patch-plugin-parser-prototype.mjs <plugin-root>");
}

const EXPECTED_VERSION = "1.0.3";
const EXPECTED_COMMIT = "9afd98119c2058a3e27b9162093b34cb5e9d24b7";
const EXPECTED_PARSER_BLOB = "c8093c9018f9a825523df61e41afa476b5cfcdbf";
const EXPECTED_GENERATOR_BLOB = "4da2dea98b3cedd64aff02ed04ea37c4b2411e45";

const PARSER_BEGIN = "// JOE_NEO_PARSER_COMPAT_PATCH_V1_BEGIN";
const PARSER_END = "// JOE_NEO_PARSER_COMPAT_PATCH_V1_END";
const GENERATOR_BEGIN = "// JOE_NEO_GENERATOR_EOF_PATCH_V1_BEGIN";
const GENERATOR_END = "// JOE_NEO_GENERATOR_EOF_PATCH_V1_END";

const packagePath = path.join(pluginRoot, "package.json");
const parserPath = path.join(pluginRoot, "src/template-compiler/parser.ts");
const generatorPath = path.join(pluginRoot, "src/template-compiler/generator.ts");

const packageJson = JSON.parse(await readFile(packagePath, "utf8"));
if (packageJson.version !== EXPECTED_VERSION) {
  throw new Error(
    `Unsupported plugin version: expected ${EXPECTED_VERSION}, got ${String(packageJson.version)}. Refusing to patch.`,
  );
}

const actualCommit = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: pluginRoot,
  encoding: "utf8",
}).trim();
if (actualCommit !== EXPECTED_COMMIT) {
  throw new Error(
    `Unsupported plugin commit: expected ${EXPECTED_COMMIT}, got ${actualCommit}. Refusing to patch.`,
  );
}

let parserSource = await readFile(parserPath, "utf8");
let generatorSource = await readFile(generatorPath, "utf8");

function count(source, marker) {
  return source.split(marker).length - 1;
}

function gitBlobSha(source) {
  const bytes = Buffer.from(source, "utf8");
  return createHash("sha1")
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest("hex");
}

const parserMarkerCount =
  count(parserSource, PARSER_BEGIN) + count(parserSource, PARSER_END);
const generatorMarkerCount =
  count(generatorSource, GENERATOR_BEGIN) + count(generatorSource, GENERATOR_END);

if (parserMarkerCount || generatorMarkerCount) {
  const complete =
    count(parserSource, PARSER_BEGIN) === 1 &&
    count(parserSource, PARSER_END) === 1 &&
    count(generatorSource, GENERATOR_BEGIN) === 1 &&
    count(generatorSource, GENERATOR_END) === 1;
  if (!complete) {
    throw new Error(
      "Detected a partial or duplicated Joe Neo patch. Refusing to continue; restore the pinned plugin checkout and retry.",
    );
  }

  const parserPatchPresent =
    parserSource.includes('activeElement.tagName === "script"') &&
    parserSource.includes('activeElement.tagName === "style"') &&
    parserSource.includes('input.startsWith("<#--", cursor)') &&
    parserSource.includes('input.startsWith("<?", cursor)');
  const generatorPatchPresent =
    generatorSource.includes("node.children.map((child) => generateNode(child)).join(\"\")");
  if (!parserPatchPresent || !generatorPatchPresent) {
    throw new Error(
      "Patch markers exist but patched code does not match the expected implementation. Refusing to continue.",
    );
  }

  console.log("Joe Neo parser compatibility patch is already applied; no changes made.");
  process.exit(0);
}

const parserBlob = gitBlobSha(parserSource);
if (parserBlob !== EXPECTED_PARSER_BLOB) {
  throw new Error(
    `Parser source fingerprint mismatch: expected ${EXPECTED_PARSER_BLOB}, got ${parserBlob}. Refusing to patch.`,
  );
}
const generatorBlob = gitBlobSha(generatorSource);
if (generatorBlob !== EXPECTED_GENERATOR_BLOB) {
  throw new Error(
    `Generator source fingerprint mismatch: expected ${EXPECTED_GENERATOR_BLOB}, got ${generatorBlob}. Refusing to patch.`,
  );
}

const parserNeedle = "  while (cursor < input.length) {\n";
if (count(parserSource, parserNeedle) !== 1) {
  throw new Error("Expected exactly one parser main loop; refusing to patch.");
}

const parserPatch = `    ${PARSER_BEGIN}
    // Preserve HTML raw-text elements without interpreting their contents as markup.
    const activeElement = stack[stack.length - 1];
    if (activeElement && (activeElement.tagName === "script" || activeElement.tagName === "style")) {
      const closePattern = new RegExp("</" + activeElement.tagName + "\\\\s*>", "i");
      const closeMatch = closePattern.exec(input.slice(cursor));
      if (!closeMatch) {
        pushNode({
          type: "text",
          value: input.slice(cursor),
          loc: createRange(input, cursor, input.length),
        });
        cursor = input.length;
        break;
      }
      if (closeMatch.index > 0) {
        const textEnd = cursor + closeMatch.index;
        pushNode({
          type: "text",
          value: input.slice(cursor, textEnd),
          loc: createRange(input, cursor, textEnd),
        });
        cursor = textEnd;
        continue;
      }
    }

    // Preserve Thymeleaf comments as opaque comment nodes.
    if (input.startsWith("<#--", cursor)) {
      const endIndex = input.indexOf("-->", cursor + 4);
      const end = endIndex === -1 ? input.length : endIndex + 3;
      pushNode({
        type: "comment",
        value: input.slice(cursor, end),
        loc: createRange(input, cursor, end),
      });
      cursor = end;
      continue;
    }

    // Preserve XML processing instructions as opaque text nodes.
    if (input.startsWith("<?", cursor)) {
      const endIndex = input.indexOf("?>", cursor + 2);
      const end = endIndex === -1 ? input.length : endIndex + 2;
      pushNode({
        type: "text",
        value: input.slice(cursor, end),
        loc: createRange(input, cursor, end),
      });
      cursor = end;
      continue;
    }
    ${PARSER_END}
`;

parserSource = parserSource.replace(parserNeedle, parserNeedle + parserPatch);

const generatorNeedle = `  if (node.selfClosing || node.rawCloseTag === null) {
    return node.rawOpenTag;
  }
`;
if (count(generatorSource, generatorNeedle) !== 1) {
  throw new Error("Expected exactly one generator EOF handling block; refusing to patch.");
}

const generatorPatch = `  ${GENERATOR_BEGIN}
  if (node.selfClosing) {
    return node.rawOpenTag;
  }

  if (node.rawCloseTag === null) {
    return `${node.rawOpenTag}${node.children.map((child) => generateNode(child)).join("")}`;
  }
  ${GENERATOR_END}
`;
generatorSource = generatorSource.replace(generatorNeedle, generatorPatch);

if (
  count(parserSource, PARSER_BEGIN) !== 1 ||
  count(parserSource, PARSER_END) !== 1 ||
  count(generatorSource, GENERATOR_BEGIN) !== 1 ||
  count(generatorSource, GENERATOR_END) !== 1
) {
  throw new Error("Post-patch marker validation failed; refusing to write files.");
}

const parserTemp = parserPath + ".joe-neo-patch.tmp";
const generatorTemp = generatorPath + ".joe-neo-patch.tmp";
try {
  await writeFile(parserTemp, parserSource, "utf8");
  await writeFile(generatorTemp, generatorSource, "utf8");
  await rename(parserTemp, parserPath);
  await rename(generatorTemp, generatorPath);
} finally {
  await rm(parserTemp, { force: true });
  await rm(generatorTemp, { force: true });
}

console.log(
  "Applied Joe Neo parser compatibility patch: script/style raw text, Thymeleaf comments, XML processing instructions, and EOF child preservation.",
);
