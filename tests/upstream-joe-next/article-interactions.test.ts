import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("article reading interactions", () => {
  it("generates stable IDs for headings that have no explicit anchor", () => {
    const article = read("src/scripts/content/article.ts");
    assert.ok(article.includes('".joe_detail__article :is(h1,h2,h3,h4,h5,h6)"'));
    assert.ok(article.includes('if (!heading.id) heading.id = `heading-${index}`'));
  });

  it("initializes a nested heading TOC and hides an empty desktop TOC", () => {
    const article = read("src/scripts/content/article.ts");
    assert.ok(article.includes('headingSelector: "h1, h2, h3, h4, h5, h6"'));
    assert.ok(article.includes('ignoreSelector: ".js-toc-ignore"'));
    assert.ok(article.includes('const empty = !toc?.querySelector("a")'));
    assert.ok(article.includes('$(".toc-container")?.setAttribute("hidden", "")'));
  });

  it("keeps the reading progress bar synchronized with scroll position", () => {
    const article = read("src/scripts/content/article.ts");
    assert.ok(article.includes('const bar = $(".joe_progress_bar")'));
    assert.ok(article.includes('document.documentElement.scrollHeight - window.innerHeight'));
    assert.ok(article.includes('listen(document, "scroll"'));
  });

  it("appends configured copyright text only when selected content is copied", () => {
    const article = read("src/scripts/content/article.ts");
    assert.ok(article.includes("export function initCopyright()"));
    assert.ok(article.includes('article.addEventListener("copy"'));
    assert.ok(article.includes("event.clipboardData.setData("));
    assert.ok(article.includes('"text/plain"'));
    assert.ok(article.includes("fillTemplate(config.post.copyRightText, siteVars())"));
  });
  it("renders safe previous and next article states at collection boundaries", () => {
    const navigation = read("src/components/post/PostNav.astro");
    assert.ok(navigation.includes("cursor.hasNext()"));
    assert.ok(navigation.includes("cursor.hasPrevious()"));
    assert.ok(navigation.includes("这已经是最新的一篇"));
    assert.ok(navigation.includes("故事从这里开始"));
    assert.ok(navigation.includes('aria-label="上一篇与下一篇"'));
  });

  it("limits related cards and excludes the current article from filler results", () => {
    const related = read("src/components/post/RelatedPosts.astro");
    assert.ok(related.includes("const MAX = 4"));
    assert.ok(related.includes("metadata.name != #vars.post.metadata.name"));
    assert.ok(related.includes("!#vars.relatedNames.contains(metadata.name)"));
    assert.ok(related.includes('aria-label="相关文章"'));
  });

  it("keeps copyright attribution and license fallback in the article footer", () => {
    const copyright = read("src/components/post/PostCopyright.astro");
    assert.ok(copyright.includes("post.owner?.displayName"));
    assert.ok(copyright.includes("post.status.permalink"));
    assert.ok(copyright.includes("CC BY-NC-SA 4.0"));
  });
  it("exposes donation popover state and keyboard toggles", () => {
    const article = read("src/scripts/content/article.ts");
    assert.ok(article.includes('icon.setAttribute("aria-expanded", "false")'));
    assert.ok(article.includes('event.key === "Enter" || event.key === " "'));
    assert.ok(article.includes('event.key === "Escape" && toggle(false)'));
  });
  it("constrains the donation popover and QR images on narrow screens", () => {
    const styles = read("src/styles/content/article.css");
    assert.ok(styles.includes("max-width: calc(100vw - 32px);"));
    assert.ok(styles.includes("width: min(160px, calc((100vw - 80px) / 2));"));
  });
  it("keeps share-link templates and Shiki copy controls wired to clipboard", () => {
    const share = read("src/components/post/ShareLinks.astro");
    const article = read("src/scripts/content/article.ts");
    assert.ok(share.includes("data-joe-share-link"));
    assert.ok(share.includes("data-template"));
    assert.ok(article.includes('$$("[data-joe-share-link]")'));
    assert.ok(article.includes('void copyText(text, "文章链接已复制")'));
    assert.ok(article.includes("export function initCodeTheme(): void"));
  });
});
