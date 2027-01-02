import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

describe("homepage category tab requests", () => {
  it("checks HTTP status before parsing the category page", () => {
    const source = readFileSync("src/scripts/features/category-tabs.ts", "utf8");
    assert.match(source, /const response = await fetch\(href\)/);
    assert.match(source, /if \(!response\.ok\) throw new Error\(\`HTTP \$\{response\.status\} while loading category articles\`\)/);
    assert.match(source, /parseFromString\(await response\.text\(\), "text\/html"\)/);
  });

  it("falls back to normal navigation when a category request fails", () => {
    const source = readFileSync("src/scripts/features/category-tabs.ts", "utf8");
    assert.match(source, /catch \(error\)[\s\S]*?分类文章加载失败[\s\S]*?location\.href = href/);
  });

  it("prevents stale category responses and stale failures from overriding the latest tab", () => {
    const source = readFileSync("src/scripts/features/category-tabs.ts", "utf8");
    assert.match(source, /if \(request !== pending\) return/);
    assert.match(
      source,
      /catch \(error\)[\s\S]*?if \(request !== pending\) return;[\s\S]*?location\.href = href/,
    );
  });
});
