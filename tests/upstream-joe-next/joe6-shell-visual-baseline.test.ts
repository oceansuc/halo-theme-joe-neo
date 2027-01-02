import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("Joe6 global shell visual baseline", () => {
  it("uses Joe6 desktop navigation typography and active underline geometry", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_header__above-nav[\s\S]*?font-size: 16px;[\s\S]*?font-weight: 600;[\s\S]*?padding: 0 8px;[\s\S]*?margin-right: 10px;/);
    assert.match(header, /bottom: 0;[\s\S]*?left: 6px;[\s\S]*?right: 6px;[\s\S]*?border-radius: 6px 6px 0 0;/);
  });

  it("keeps the Joe6 dropdown link typography while retaining the accessible toggle", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_dropdown__toggle/);
    assert.match(header, /\.joe_dropdown__link[\s\S]*?font-size: 16px;[\s\S]*?font-weight: 600;/);
    assert.match(header, /\.joe_dropdown__menu[\s\S]*?border-top: 3px solid var\(--theme\);/);
  });

  it("matches Joe6 sidebar card width, title rhythm and content padding", () => {
    const aside = read("src/styles/layout/aside.css");
    assert.match(aside, /--aside-width: 280px;/);
    assert.match(aside, /font-size: 16px;[\s\S]*?height: 45px;[\s\S]*?line-height: 45px;[\s\S]*?padding: 0 15px;/);
    assert.match(aside, /\.joe_aside__item-contain[\s\S]*?padding: 15px;/);
    assert.match(aside, /\.joe_aside__item-title[\s\S]*?border-bottom: 1px solid var\(--border-base\);/);
  });

  it("matches Joe6 featured category card radius and image hover treatment", () => {
    const list = read("src/styles/components/list.css");
    assert.match(list, /\.joe_index__hot-list[\s\S]*?\.item[\s\S]*?border-radius: var\(--radius-inner\);/);
    assert.match(list, /\.joe_index__hot-list[\s\S]*?\.image[\s\S]*?opacity: 0\.85;[\s\S]*?transform: scale\(1\.1\);/);
    assert.match(list, /\.joe_index__hot-list[\s\S]*?\.title[\s\S]*?height: 30px;[\s\S]*?width: 100%;/);
  });

  it("keeps homepage carousel breakpoints aligned with Joe6 responsive widths", () => {
    const home = read("src/styles/pages/index.css");
    assert.match(home, /@media \(max-width: 1200px\)[\s\S]*?\.swiper[\s\S]*?height: 360px;/);
    assert.match(home, /@media \(max-width: 1130px\)[\s\S]*?\.swiper[\s\S]*?height: 350px;/);
    assert.match(home, /@media \(max-width: 992px\)[\s\S]*?\.swiper[\s\S]*?height: 340px;/);
    assert.match(home, /@media \(max-width: 768px\)[\s\S]*?\.swiper[\s\S]*?height: 300px;/);
    assert.match(home, /@media \(max-width: 500px\)[\s\S]*?\.swiper[\s\S]*?height: 220px;/);
    assert.match(home, /@media \(max-width: 500px\)[\s\S]*?\.joe_index__hot-list[\s\S]*?height: 70px;/);
  });

  it("preserves responsive article-list truncation and compact metadata", () => {
    const list = read("src/styles/components/list.css");
    assert.match(list, /\.joe_list__item[\s\S]*?\.title[\s\S]*?-webkit-line-clamp: 2;[\s\S]*?overflow: hidden;/);
    assert.match(list, /\.abstract[\s\S]*?-webkit-line-clamp: 2;[\s\S]*?max-height: 44px;/);
    assert.match(list, /@container joe-list \(max-width: 600px\)[\s\S]*?\.abstract[\s\S]*?display: none;/);
    assert.match(list, /@container joe-list \(max-width: 470px\)[\s\S]*?padding: 12px 0;/);
  });

  it("handles failed pagination requests without silently removing the load-more control", () => {
    const index = read("src/scripts/pages/index.ts");
    assert.match(index, /const response = await fetch\(next\)/);
    assert.match(index, /if \(!response\.ok\) throw new Error/);
    assert.match(index, /button\.textContent = "加载失败，点击重试"/);
    assert.match(index, /button\.dataset\.loading = "false"/);
  });

  it("keeps empty image fallback and prevents repeated fallback loops", () => {
    const fallback = read("src/scripts/features/image-fallback.ts");
    assert.match(fallback, /export function fillEmptyImages/);
    assert.match(fallback, /img\.dataset\.fallbackApplied === "true"/);
    assert.match(fallback, /if \(img\.dataset\.fallbackApplied === "true"\) return/);
    assert.match(fallback, /assetUrl\("images\/default_thumbnail\.png"\)/);
  });

  it("renders accessible pagination with a bounded page window and disabled edge states", () => {
    const pagination = read("src/components/list/Pagination.astro");
    const styles = read("src/styles/components/pagination.css");
    assert.match(pagination, /<nav aria-label="分页"/);
    assert.match(pagination, /th:each="n : \$\{#numbers\.sequence\(winStart, winEnd\)\}"/);
    assert.ok(pagination.includes("aria-current="));
    assert.ok(pagination.includes("? 'page' : null"));
    assert.match(pagination, /hasPrevious\(\) \? '' : 'disabled'/);
    assert.match(pagination, /hasNext\(\) \? '' : 'disabled'/);
    assert.match(styles, /&\.active[\s\S]*?background: var\(--theme-solid\)/);
    assert.match(styles, /&\.disabled[\s\S]*?pointer-events: none/);
  });

  it("preserves Joe6 mobile drawer dimensions and card spacing", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_header__slideout[\s\S]*?width: 78%;[\s\S]*?max-width: 480px;/);
    assert.match(header, /\.joe_header__slideout-wrap[\s\S]*?padding: 135px 15px 15px;/);
    assert.match(header, /\.joe_header__slideout-image[\s\S]*?height: 150px;/);
    assert.match(header, /\.joe_header__slideout-author[\s\S]*?margin-bottom: 15px;[\s\S]*?padding: 15px;/);
    assert.match(header, /\.joe_header__slideout-count[\s\S]*?margin-bottom: 15px;[\s\S]*?padding: 10px 15px;/);
    assert.match(header, /\.joe_header__slideout-menu[\s\S]*?padding: 10px 15px;/);
  });

  it("measures a fixed footer after runtime and anniversary content is initialized", () => {
    const footer = read("src/scripts/features/footer.ts");
    const runtimeInit = footer.indexOf("initRuntime();");
    const anniversaryInit = footer.indexOf("initAnniversary();");
    const fixedMeasure = footer.indexOf("initFixedFooter();", footer.indexOf("export function initFooter"));
    assert.ok(runtimeInit >= 0 && anniversaryInit > runtimeInit && fixedMeasure > anniversaryInit);
    assert.match(footer, /new ResizeObserver\(updateSpacing\)\.observe\(footer\)/);
    assert.match(footer, /window\.addEventListener\("resize", updateSpacing/);
  });

  it("retains expanded footer information and compact mobile stacking", () => {
    const footer = read("src/components/layout/Footer.astro");
    const styles = read("src/styles/layout/footer.css");
    assert.match(footer, /joe_footer__life/);
    assert.match(footer, /joe_footer__nav/);
    assert.match(footer, /joe_footer__bar/);
    assert.match(styles, /@media \(max-width: 768px\)[\s\S]*?\.joe_footer__show[\s\S]*?flex-direction: column;/);
    assert.match(styles, /:focus-visible/);
    assert.ok(styles.includes("padding-top: 24px;"));
    assert.ok(styles.includes("padding-bottom: 20px;"));
    assert.ok(styles.includes("font-size: 32px;"));
    assert.ok(styles.includes("gap: 12px 36px;"));
  });

  it("hides floating actions while the footer is in view to prevent overlap", () => {
    const actions = read("src/scripts/features/actions.ts");
    const styles = read("src/styles/components/action.css");
    assert.match(actions, /function initFooterAvoidance/);
    assert.match(actions, /function initFooterAvoidance/);
    assert.match(actions, /\$\(".joe_detail-wrapper"\) \|\| \$\(".joe_detail__article"\)/);
    assert.match(actions, /document\.createTreeWalker\(article, NodeFilter\.SHOW_TEXT/);
    assert.ok(actions.includes('article.querySelectorAll("img, iframe, video, pre, table, .mermaid, svg")'));
    assert.ok(actions.includes("actions.classList.toggle(\"joe_action--content-overlap\", textOverlap)"));
    assert.ok(actions.includes("rect.left < dock.right && rect.right > dock.left"));
    assert.ok(actions.includes("rect.top < dock.bottom && rect.bottom > dock.top"));
    assert.ok(styles.includes(".joe_action.joe_action--footer-visible"));
    assert.ok(styles.includes(".joe_action.joe_action--content-overlap"));
    assert.ok(styles.includes("visibility: hidden;"));
  });

  it("keeps desktop dropdown and nested submenu geometry aligned with Joe6", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_dropdown__menu[\s\S]*?min-width: 90px;[\s\S]*?max-width: 200px;/);
    assert.match(header, /\.joe_dropdown__menu[\s\S]*?a[\s\S]*?height: 34px;[\s\S]*?line-height: 34px;[\s\S]*?padding: 0 15px;/);
    assert.match(header, /\.joe_nav_sub[\s\S]*?left: 100%;[\s\S]*?top: 0;[\s\S]*?padding-left: 7px;/);
    assert.ok(header.includes("box-shadow: 0 0 10px rgb(0 0 0 / 15%);"));
    assert.ok(header.includes("box-shadow: 7px 3px 8px 0 rgb(0 0 0 / 15%);"));
    assert.ok(header.includes("box-shadow: 0 2px 10px 0 rgb(0 0 0 / 20%);"));
  });
  it("keeps desktop header tools in one right-aligned toolbar group", () => {
    const navbar = read("src/components/navbar/Navbar.astro");
    const header = read("src/styles/layout/header.css");
    const start = navbar.indexOf('<div class="joe_header__above-search">');
    const end = navbar.indexOf("<!-- 手机端：右侧按钮组隐藏时", start);
    assert.ok(start >= 0 && end > start, "desktop toolbar wrapper should be present");
    const toolbar = navbar.slice(start, end);
    assert.match(toolbar, /data-joe-search/);
    assert.match(toolbar, /class="joe_header__mode"/);
    assert.match(toolbar, /<MusicPlayer\s*\/>/);
    assert.match(toolbar, /class="joe_header__console"/);
    assert.match(toolbar, /class="nav_login"/);
    assert.match(header, /\.joe_header__above-search[\s\S]*?margin-left: auto;[\s\S]*?display: flex;[\s\S]*?gap: 4px;/);
    assert.match(header, /\.nav_login \{[\s\S]*?flex: none;/);
  });

  it("keeps the mobile menu trigger flex-aligned below 500px", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /@media \(max-width: 500px\)[\s\S]*?\.joe_header__above-slideicon[\s\S]*?display: flex;/);
  });

  it("keeps the mobile menu trigger aligned with the 40px header action targets", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_header__above-slideicon[\s\S]*?width: 40px;[\s\S]*?height: 40px;[\s\S]*?align-items: center;[\s\S]*?justify-content: center;/);
    assert.match(header, /\.joe_header__above-slideicon[\s\S]*?:focus-visible[\s\S]*?outline: 2px solid var\(--theme-text\);/);
    assert.match(header, /@media \(max-width: 768px\)[\s\S]*?\.joe_header__above-slideicon[\s\S]*?display: flex;/);
  });

  it("keeps the centered mobile logo clear of the left and right header controls", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /@media \(max-width: 768px\)[\s\S]*?\.joe_header__above-logo[\s\S]*?max-width: calc\(100% - 120px\);[\s\S]*?overflow: hidden;[\s\S]*?text-overflow: ellipsis;/);
    assert.match(header, /\.joe_header__above-logo[\s\S]*?img[\s\S]*?max-width: 100%;/);
  });

  it("keeps the mobile search control aligned with the 40px header action targets", () => {
    const header = read("src/styles/layout/header.css");
    assert.match(header, /\.joe_header__above-searchicon[\s\S]*?width: 40px;[\s\S]*?height: 40px;[\s\S]*?align-items: center;[\s\S]*?justify-content: center;/);
    assert.match(header, /\.joe_header__above-searchicon[\s\S]*?:focus-visible[\s\S]*?outline: 2px solid var\(--theme-text\);/);
    assert.match(header, /@media \(max-width: 768px\)[\s\S]*?\.joe_header__above-searchicon[\s\S]*?display: flex;/);
  });

  it("defaults to Joe6 classic navigation while retaining the optional islands style", () => {
    const settings = read("settings.yaml");
    const defaults = read("src/config/setting-defaults.ts");
    const navbar = read("src/components/navbar/Navbar.astro");
    assert.match(settings, /name: style[\s\S]*?label: 导航样式[\s\S]*?value: classic/);
    assert.match(settings, /value: islands[\s\S]*?label: 阅读条/);
    assert.match(settings, /value: classic[\s\S]*?label: 经典/);
    assert.ok(defaults.includes('"navbar.style": "classic"'));
    assert.ok(navbar.includes("theme.config.navbar.style ?: 'classic'"));
  });

});
