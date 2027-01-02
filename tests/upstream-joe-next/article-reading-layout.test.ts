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

  it("covers the complete classic article visual hierarchy and footer modules", () => {
    const body = readFileSync("src/components/post/ArticleBody.astro", "utf8");
    const operate = readFileSync("src/components/post/PostOperate.astro", "utf8");
    const copyright = readFileSync("src/components/post/PostCopyright.astro", "utf8");
    const navigation = readFileSync("src/components/post/PostNav.astro", "utf8");
    const related = readFileSync("src/components/post/RelatedPosts.astro", "utf8");
    const styles = readFileSync("src/styles/pages/post.css", "utf8");
    assert.match(body, /class="joe_detail__title"/);
    assert.match(body, /class="joe_detail__count"/);
    assert.match(body, /class=\{`joe_detail__article animated fadeIn`\}/);
    assert.match(operate, /class="joe_detail__operate"/);
    assert.match(copyright, /class="joe_detail__copyright"/);
    assert.match(navigation, /aria-label="上一篇与下一篇"/);
    assert.match(related, /aria-label="相关文章"/);
    assert.match(styles, /\.joe_post__pagination[\s\S]*?grid-template-columns: 1fr 1fr;/);
    assert.match(styles, /\.joe_related__list[\s\S]*?grid-auto-flow: column[\s\S]*?scroll-snap-type: x mandatory;/);
  });

  it("preserves article metadata, TOC, and operation controls at desktop widths", () => {
    const body = readFileSync("src/components/post/ArticleBody.astro", "utf8");
    const article = readFileSync("src/scripts/content/article.ts", "utf8");
    const styles = readFileSync("src/styles/content/article.css", "utf8");
    const page = readFileSync("src/styles/pages/post.css", "utf8");
    assert.match(body, /class="joe_detail__count-information"/);
    assert.match(body, /data-joe-word-count/);
    assert.match(article, /headingSelector: "h1, h2, h3, h4, h5, h6"/);
    assert.match(page, /\.toc-container[\s\S]*?max-height: calc\(100vh - 150px\)/);
    assert.match(styles, /\.joe_detail__operate[\s\S]*?max-width: var\(--reading-width, none\)/);
    assert.match(styles, /\.joe_detail__copyright[\s\S]*?word-break: break-word;/);
  });

  it("keeps the mobile floating action dock compact and clear of screen edges", () => {
    const actions = readFileSync("src/styles/components/action.css", "utf8");
    assert.match(actions, /@media \(max-width: 500px\)[\s\S]*?bottom: calc\(16px \+ env\(safe-area-inset-bottom\)\)/);
    assert.match(actions, /@media \(max-width: 500px\)[\s\S]*?right: 12px/);
    assert.match(actions, /@media \(max-width: 500px\)[\s\S]*?\.joe_action_item[\s\S]*?width: 38px;[\s\S]*?height: 38px;/);
  });

  it("checks article mobile typography, metadata density, media sizing, and footer cards", () => {
    const article = readFileSync("src/styles/content/article.css", "utf8");
    const page = readFileSync("src/styles/pages/post.css", "utf8");
    const tablet = article.slice(article.indexOf("@media (max-width: 768px)"), article.indexOf("/* 窄屏：收款码"));
    const phone = article.slice(article.indexOf("@media (max-width: 500px)"), article.indexOf("/* 暗黑模式 */"));
    assert.match(tablet, /\.joe_detail__title[\s\S]*?font-size: 18px;/);
    assert.match(tablet, /\.joe_detail__count-information[\s\S]*?\.avatar[\s\S]*?display: none;/);
    assert.match(tablet, /\.joe_detail__article[\s\S]*?font-size: calc\(14px \* var\(--reading-scale, 1\)\)/);
    assert.match(tablet, /\.joe_detail__copyright[\s\S]*?font-size: 13px;/);
    assert.match(phone, /\.joe_detail[\s\S]*?padding: 12px;/);
    assert.match(phone, /\.joe_detail__count-created[\s\S]*?display: none;/);
    assert.match(phone, /\.joe_detail__article[\s\S]*?pre\[class\*="language-"\][\s\S]*?font-size: 13px;/);
    assert.match(page, /@media \(max-width: 500px\)[\s\S]*?\.joe_post__pagination[\s\S]*?grid-template-columns: 1fr;/);
    assert.match(page, /@media \(max-width: 768px\)[\s\S]*?grid-auto-columns: 44%;/);
    assert.match(article, /@media \(max-width: 768px\)[\s\S]*?\.joe_detail__article iframe,[\s\S]*?\.joe_detail__article video[\s\S]*?min-width: 0;/);
  });

