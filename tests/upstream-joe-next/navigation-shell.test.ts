import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("global navigation shell", () => {
  it("connects the mobile menu trigger to a labelled navigation drawer", () => {
    const navbar = read("src/components/navbar/Navbar.astro");
    const drawer = read("src/components/navbar/MobileDrawer.astro");
    assert.match(navbar, /aria-controls="joe-mobile-drawer"/);
    assert.match(navbar, /aria-expanded="false"/);
    assert.match(drawer, /<nav[\s\S]*id="joe-mobile-drawer"/);
    assert.match(drawer, /aria-label="移动端主导航"/);
  });

  it("matches mobile navigation items by URL rather than desktop item position", () => {
    const navigation = read("src/scripts/features/navigation.ts");
    assert.match(navigation, /markBest\(\$\$<HTMLAnchorElement>\("\.panel-side-menu a\[href\]"\)\)/);
    assert.doesNotMatch(navigation, /links\.indexOf\(best\)/);
  });

  it("opens desktop dropdowns when reached by keyboard focus", () => {
    const dropdown = read("src/scripts/features/nav-dropdown.ts");
    assert.match(dropdown, /dropdown\.addEventListener\("focusin"/);
    assert.match(dropdown, /aria-expanded/);
  });

  it("makes nested mobile menus keyboard-operable and exposes expanded state", () => {
    const drawer = read("src/components/navbar/MobileDrawer.astro");
    const navigation = read("src/scripts/features/navigation.ts");
    assert.match(drawer, /role="button" tabindex="0" aria-expanded="false"/);
    assert.match(navigation, /panel\.dispatchEvent\(new MouseEvent\("click"/);
    assert.match(navigation, /panel\.setAttribute\("aria-expanded", String\(open\)\)/);
  });

  it("supports Escape to close the mobile drawer", () => {
    const navigation = read("src/scripts/features/navigation.ts");
    assert.match(navigation, /event\.key === "Escape" && \$\("\.joe_header__slideout\.active, \.joe_header__toc\.active"\)/);
    assert.match(navigation, /drawerToggle\?\.setAttribute\("aria-expanded", "false"\)/);
  });

  it("supports keyboard entry into nested desktop submenus", () => {
    const header = read("src/styles/layout/header.css");
    const dropdown = read("src/scripts/features/nav-dropdown.ts");
    assert.match(header, /\.joe_nav_sub-li[\s\S]*?:focus-within[\s\S]*?\.joe_nav_sub[\s\S]*?visibility: visible;/);
    assert.match(dropdown, /event\.key === "ArrowDown"/);
    assert.match(dropdown, /event\.key === "Escape"/);
    assert.match(dropdown, /dropdown\.addEventListener\("focusout"/);
  });
  it("keeps the Halo runtime smoke aligned with the real admin settings flow", () => {
    const smoke = read("scripts/halo-2.28.1-smoke.mjs");
    assert.match(smoke, /getByRole\("combobox", \{ name: "颜色模式" \}\)/);
    assert.match(smoke, /selectedOptions = await optionList\.evaluateAll/);\n    assert.match(smoke, /ariaSelected === "true"/);\n    assert.match(smoke, /saveThroughAdmin\("dark"/);
    assert.match(smoke, /saveThroughAdmin\("auto"/);
    assert.match(smoke, /saveThroughAdmin\("user"/);
    assert.match(smoke, /SETTINGS_ONLY/);
  });

  it("makes the mobile article TOC drawer accessible and dismissible", () => {
    const navbar = read("src/components/navbar/Navbar.astro");
    const actions = read("src/components/layout/Actions.astro");
    const navigation = read("src/scripts/features/navigation.ts");
    assert.match(navbar, /id="joe-mobile-toc-drawer"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*tabindex="-1"/);
    assert.match(actions, /class="joe_action_item toc"[\s\S]*?aria-controls="joe-mobile-toc-drawer"[\s\S]*?aria-expanded="false"/);
    assert.match(navigation, /target\.matches\("\.joe_header__toc"\)[\s\S]*?target\.focus/);
    assert.match(navigation, /const tocWasOpen = !!\$\("\.joe_header__toc\.active"\)/);
    assert.match(navigation, /tocToggle\?\.setAttribute\("aria-expanded", "false"\)/);
    assert.match(navigation, /else if \(restoreScroll && tocWasOpen\) tocToggle\?\.focus/);
    assert.match(navigation, /\.joe_header__slideout\.active, \.joe_header__toc\.active/);
  });
});
