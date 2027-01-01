import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(process.argv[2] ?? "");
const reportPath = process.argv[3] ? path.resolve(process.argv[3]) : undefined;
if (!process.argv[2]) {
  throw new Error("Usage: node scripts/verify-joe-next-full-build.mjs <joe-next-root> [report-json]");
}

const walk = (directory) => {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : entry.isFile() ? [full] : [];
  });
};
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");
const relative = (base, file) => path.relative(base, file).split(path.sep).join("/");
const pagesRoot = path.join(root, "src/pages");
const publicRoot = path.join(root, "public");
const outputRoot = path.join(root, "templates");
const assetsRoot = path.join(outputRoot, "assets");

assert.ok(existsSync(pagesRoot), "Joe Next src/pages directory is missing");
assert.ok(existsSync(publicRoot), "Joe Next public directory is missing");
assert.ok(existsSync(outputRoot), "Astro templates output directory is missing");

const sourcePages = walk(pagesRoot).filter((file) => /\.(astro|md|mdx)$/.test(file));
assert.equal(sourcePages.length, 20, "Pinned Joe Next baseline should contain 20 page entry points");

const expectedPages = sourcePages.map((file) =>
  relative(pagesRoot, file).replace(/\.(astro|md|mdx)$/, ".html"),
);
const missingPages = expectedPages.filter((file) => !existsSync(path.join(outputRoot, file)));
assert.deepEqual(missingPages, [], "Every Astro page entry must produce a corresponding templates HTML file");

const layoutFile = path.join(outputRoot, "layout.html");
assert.ok(existsSync(layoutFile), "Halo plugin layout template must be emitted as templates/layout.html");
const layoutHtml = readFileSync(layoutFile, "utf8");
assert.ok(layoutHtml.includes("th:fragment="), "layout.html must retain the Thymeleaf fragment declaration");
assert.ok(layoutHtml.includes("th:replace="), "layout.html must retain Thymeleaf fragment replacement");

const publicFiles = walk(publicRoot);
assert.equal(publicFiles.length, 118, "Pinned Joe Next baseline should contain 118 public assets");
const missingAssets = [];
const changedAssets = [];
for (const sourceFile of publicFiles) {
  const rel = relative(publicRoot, sourceFile);
  const outputFile = path.join(outputRoot, rel);
  if (!existsSync(outputFile)) {
    missingAssets.push(rel);
    continue;
  }
  if (hash(readFileSync(sourceFile)) !== hash(readFileSync(outputFile))) {
    changedAssets.push(rel);
  }
}
assert.deepEqual(missingAssets, [], "Every public file must be copied into templates byte-for-byte");
assert.deepEqual(changedAssets, [], "Astro must not transform public files");

assert.ok(existsSync(assetsRoot), "templates/assets output directory is missing");
const generatedAssets = walk(assetsRoot).map((file) => relative(assetsRoot, file));
const jsAssets = generatedAssets.filter((file) => file.endsWith(".js"));
const cssAssets = generatedAssets.filter((file) => file.endsWith(".css"));
assert.ok(jsAssets.length > 0, "Astro should emit JavaScript assets");

const themeYaml = readFileSync(path.join(root, "theme.yaml"), "utf8");
const astroConfig = readFileSync(path.join(root, "astro.config.mjs"), "utf8");
assert.match(themeYaml, /name:\s*theme-joe-next/, "theme.yaml metadata.name must remain theme-joe-next");
assert.ok(astroConfig.includes('base: "/themes/theme-joe-next"'), "Astro base path must match the Halo theme name");

const htmlFiles = walk(outputRoot).filter((file) => file.endsWith(".html"));
const unresolvedThemeAssets = [];
for (const htmlFile of htmlFiles) {
  const html = readFileSync(htmlFile, "utf8");
  for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
    const url = match[1];
    const prefix = "/themes/theme-joe-next/";
    if (!url.startsWith(prefix)) continue;
    const relativeAsset = url.slice(prefix.length).split(/[?#]/, 1)[0];
    const resolved = path.join(outputRoot, relativeAsset);
    if (!existsSync(resolved)) {
      unresolvedThemeAssets.push({ page: relative(outputRoot, htmlFile), url });
    }
  }
  assert.ok(!/<\/?th-block\b/.test(html), `Unrestored th-block placeholder in ${relative(outputRoot, htmlFile)}`);
}
assert.deepEqual(unresolvedThemeAssets, [], "Every emitted /themes/theme-joe-next/ asset URL must resolve inside templates/");

const zipFiles = walk(path.join(root, "dist")).filter((file) => file.endsWith(".zip"));
assert.ok(zipFiles.length > 0, "pnpm build must produce a Halo theme ZIP package");
const packageEntries = zipFiles.flatMap((zip) =>
  execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trim().split("\n").filter(Boolean),
);
assert.ok(packageEntries.some((entry) => entry.endsWith("theme.yaml")), "Theme ZIP must contain theme.yaml");
assert.ok(
  packageEntries.some((entry) => entry.endsWith("templates/index.html")),
  "Theme ZIP must contain the generated homepage template",
);
assert.ok(
  packageEntries.some((entry) => entry.endsWith("templates/layout.html")),
  "Theme ZIP must contain the generated Halo layout fragment",
);

const report = {
  source: {
    repository: "acanyo/theme-joe-next",
    commit: "5bf5f47084e261b5de438d124fb7f7a82641dddd",
    astroVersion: "7.4.2",
    nodeVersion: "22.23.4",
    pnpmVersion: "10.26.0",
  },
  pages: {
    sourceEntries: sourcePages.length,
    emittedHtml: expectedPages.length,
    missing: missingPages,
    files: expectedPages,
  },
  fragments: {
    layoutTemplate: "layout.html",
    thymeleafFragmentPreserved: true,
    thymeleafReplacePreserved: true,
  },
  publicAssets: {
    sourceFiles: publicFiles.length,
    copiedByteIdentically: publicFiles.length - missingAssets.length - changedAssets.length,
    missing: missingAssets,
    changed: changedAssets,
  },
  generatedAssets: {
    total: generatedAssets.length,
    javascript: jsAssets.length,
    css: cssAssets.length,
  },
  resourcePaths: {
    base: "/themes/theme-joe-next",
    unresolved: unresolvedThemeAssets,
  },
  packages: zipFiles.map((file) => ({
    file: relative(root, file),
    bytes: statSync(file).size,
  })),
};

if (reportPath) {
  mkdirSync(path.dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
}
console.log(JSON.stringify(report, null, 2));
console.log("Joe Next full-build verification passed.");
