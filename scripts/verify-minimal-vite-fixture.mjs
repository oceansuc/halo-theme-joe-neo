import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const fixtureRoot = process.argv[2];
if (!fixtureRoot) {
  throw new Error("Usage: node scripts/verify-minimal-vite-fixture.mjs <fixture-root>");
}

const outputRoot = path.join(fixtureRoot, "templates");
const requiredFiles = [
  "index.html",
  "archives.html",
  "fragments/header.html",
  "assets/fixture.svg",
  "assets/sentinel.txt",
];

for (const relativePath of requiredFiles) {
  assert.ok(
    existsSync(path.join(outputRoot, relativePath)),
    "Expected build output is missing: templates/" + relativePath,
  );
}

const indexHtml = readFileSync(path.join(outputRoot, "index.html"), "utf8");
const fragmentHtml = readFileSync(path.join(outputRoot, "fragments/header.html"), "utf8");
const sentinel = readFileSync(path.join(outputRoot, "assets/sentinel.txt"), "utf8");

assert.ok(indexHtml.includes('th:replace="~{fragments/header :: header}"'), "Thymeleaf th:replace must remain intact");
assert.ok(fragmentHtml.includes('th:fragment="header"'), "Thymeleaf th:fragment must remain intact");
assert.ok(indexHtml.includes("/themes/joe-neo-fixture/assets/fixture.svg"), "public asset URL must include the Halo theme base path");
assert.equal(sentinel, "joe-neo-public-assets-copy-check\n", "public/assets content must be copied byte-for-byte");

const assetFiles = readdirSync(path.join(outputRoot, "assets"));
assert.ok(assetFiles.some((file) => file.endsWith(".css")), "Expected bundled CSS asset");
assert.ok(assetFiles.some((file) => file.endsWith(".js")), "Expected bundled JavaScript asset");

const cssUrl = indexHtml.match(/href="([^"]+\.css)"/)?.[1];
const jsUrl = indexHtml.match(/src="([^"]+\.js)"/)?.[1];
assert.ok(cssUrl?.startsWith("/themes/joe-neo-fixture/assets/"), "CSS URL must use the configured theme base path");
assert.ok(jsUrl?.startsWith("/themes/joe-neo-fixture/assets/"), "JavaScript URL must use the configured theme base path");

console.log("PASS MPA entries: index.html and archives.html");
console.log("PASS independent Thymeleaf fragment output: fragments/header.html");
console.log("PASS Thymeleaf th:replace/th:fragment preserved");
console.log("PASS public/assets copied byte-for-byte");
console.log("PASS CSS/JS bundling and /themes/joe-neo-fixture resource paths");
console.log("Minimal Vite fixture checks passed: 5/5");
