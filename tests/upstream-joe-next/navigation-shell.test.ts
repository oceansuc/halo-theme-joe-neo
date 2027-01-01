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

  it("supports Escape to close the mobile drawer", () => {
    const navigation = read("src/scripts/features/navigation.ts");
    assert.match(navigation, /event\.key === "Escape" && \$\("\.joe_header__slideout\.active"\)/);
    assert.match(navigation, /drawerToggle\?\.setAttribute\("aria-expanded", "false"\)/);
  });
});
