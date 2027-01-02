import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

describe("article reading layout", () => {
  it("uses Joe6 classic article header by default while preserving immersive as an option", () => {
    const settings = readFileSync("settings.yaml", "utf8");
    const defaults = readFileSync("src/config/setting-defaults.ts", "utf8");
    const hero = readFileSync("src/components/post/PostHero.astro", "utf8");
    const body = readFileSync("src/components/post/ArticleBody.astro", "utf8");
    const page = readFileSync("src/pages/post.astro", "utf8");
    assert.match(settings, /name: header_style[\s\S]*?value: classic/);
    assert.ok(defaults.includes('"post.header_style": "classic"'));
    assert.ok(hero.includes("theme.config.post.header_style ?: 'classic'"));
    assert.ok(body.includes("theme.config.post.header_style ?: 'classic'"));
    assert.ok(page.includes("theme.config.post.header_style ?: 'classic'"));
    assert.ok(settings.includes("label: 沉浸头图"));
  });

  it("styles nested article iframes and videos as responsive media", () => {
    const styles = readFileSync("src/styles/content/article.css", "utf8");
    assert.match(styles, /\.joe_detail__article\s*\{[\s\S]*?\n  iframe\s*\{/);
    assert.match(styles, /iframe\s*\{[\s\S]*?width: 100%;[\s\S]*?min-width: 700px;[\s\S]*?max-width: 100%;/);
    assert.match(styles, /video\s*\{[\s\S]*?width: 100%;[\s\S]*?min-width: 700px;[\s\S]*?max-width: 100% !important;/);
    assert.match(styles, /@media \(max-width: 768px\)[\s\S]*?\.joe_detail__article iframe,[\s\S]*?\.joe_detail__article video\s*\{[\s\S]*?width: 100%;[\s\S]*?min-width: 0;/);
  });

  it("matches Joe6 classic article title and body vertical spacing", () => {
    const styles = readFileSync("src/styles/content/article.css", "utf8");
    const titleBlock = styles.slice(styles.indexOf(".joe_detail__title {"), styles.indexOf(".joe_detail__count {"));
    const articleBlock = styles.slice(styles.indexOf(".joe_detail__article {"));
    assert.ok(titleBlock.includes("margin-bottom: 30px;"));
    assert.ok(articleBlock.includes("padding: 15px 0 30px;"));
  });

  it("omits optional author UI when an article owner is unavailable", () => {
    const body = readFileSync("src/components/post/ArticleBody.astro", "utf8");
    const hero = readFileSync("src/components/post/PostHero.astro", "utf8");
    const copyright = readFileSync("src/components/post/PostCopyright.astro", "utf8");
    assert.ok(body.includes('author?.metadata?.name == post.spec.owner'));
    assert.ok(body.includes('author != null and author?.metadata?.name == post.spec.owner'));
    assert.ok(hero.includes('class="joe_post_hero__byline" th:if="${author != null and author?.metadata?.name == post.spec.owner'));
    assert.ok(copyright.includes('post.owner?.metadata?.name == post.spec.owner'));
  });

  it("hides related posts when both matching and filler lists are empty", () => {
    const related = readFileSync("src/components/post/RelatedPosts.astro", "utf8");
    assert.ok(related.includes('th:unless="${#lists.isEmpty(relatedPosts) and #lists.isEmpty(fillerPosts)}"'));
    assert.ok(related.includes('th:if="${theme.config.post.related_cards}"'));
  });

  it("keeps article content constrained by the configured reading width", () => {
    const styles = readFileSync("src/styles/content/article.css", "utf8");
    assert.match(styles, /\.joe_detail__article\s*\{[\s\S]*?max-width: var\(--reading-width, none\)/);
    assert.match(styles, /\.joe_detail__article\s*\{[\s\S]*?word-break: break-word;/);
  });
  it("uses immersive hero metadata in article copy templates", () => {
    const article = readFileSync("src/scripts/content/article.ts", "utf8");
    assert.ok(article.includes('$(".joe_detail")?.dataset.title?.trim()'));
    assert.match(article, /\.joe_detail__title, \.joe_post_hero__title/);
    assert.match(article, /\.joe_detail__count \.author \.link, \.joe_post_hero__author a/);
  });
  it("wraps long article hero titles and keeps narrow reading tables scrollable", () => {
    const hero = readFileSync("src/styles/pages/post-hero.css", "utf8");
    const article = readFileSync("src/styles/content/article.css", "utf8");
    assert.ok(hero.includes("text-wrap: balance;"));
    assert.ok(hero.includes("overflow-wrap: anywhere;"));
    assert.match(article, /table\s*\{[\s\S]*?overflow-x: auto;/);
  });
  it("uses a theme-aware surface for Mermaid diagrams in dark mode", () => {
    const article = readFileSync("src/styles/content/article.css", "utf8");
    assert.match(article, /\.mermaid\s*\{[\s\S]*?background: var\(--fill-base\);/);
    const script = readFileSync("src/scripts/content/article.ts", "utf8");
    assert.ok(script.includes("export function initCodeTheme(): void"));
    assert.ok(script.includes('root.setAttribute("data-color-scheme", scheme)'));
    assert.ok(script.includes('attributeFilter: ["data-mode"]'));
    const page = readFileSync("src/scripts/pages/post.ts", "utf8");
    assert.ok(page.includes("initCodeTheme()"));
  });
});
