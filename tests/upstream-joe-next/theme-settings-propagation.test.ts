import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import {
  SERVER_CONFIG_FIELDS,
  buildServerConfigExpression,
  normalizeThemeConfig,
  type RawThemeConfig,
} from "../../src/config/theme-config.ts";

describe("appearance settings propagation contract", () => {
  it("defines the same persisted color mode key in Halo settings and server injection", () => {
    const settings = parse(readFileSync("settings.yaml", "utf8")) as {
      spec: { forms: Array<{ group: string; formSchema: Array<Record<string, unknown>> }> };
    };
    const appearance = settings.spec.forms.find((form) => form.group === "appearance");
    assert.ok(appearance);
    const colorMode = appearance.formSchema.find((field) => field.name === "color_mode");
    const lightHours = appearance.formSchema.find((field) => field.name === "light_hours");
    assert.equal(colorMode?.value, "user");
    assert.equal(lightHours?.value, "5:00~19:00");
    assert.match(SERVER_CONFIG_FIELDS.themeMode, /theme\.config\.appearance\?\.color_mode/);
    assert.match(SERVER_CONFIG_FIELDS.lightTimeScope, /theme\.config\.appearance\?\.light_hours/);
    assert.match(buildServerConfigExpression(), /'themeMode': theme\.config\.appearance/);
  });

  it("preserves all saved modes and falls back safely for invalid values", () => {
    for (const themeMode of ["user", "auto", "light", "dark"]) {
      assert.equal(
        normalizeThemeConfig({ themeMode } as RawThemeConfig, "/assets").themeMode,
        themeMode,
      );
    }
    const dark = normalizeThemeConfig(
      { themeMode: "dark", lightTimeScope: "6:30~18:30" } as RawThemeConfig,
      "/themes/joe/assets/",
    );
    assert.equal(dark.lightTimeScope, "6:30~18:30");
    assert.equal(dark.assetsBase, "/themes/joe/assets");

    const invalid = normalizeThemeConfig(
      { themeMode: "unexpected", lightTimeScope: null } as RawThemeConfig,
      "/assets",
    );
    assert.equal(invalid.themeMode, "user");
    assert.equal(invalid.lightTimeScope, "5:00~19:00");
  });

  it("applies the injected saved mode before the first paint", () => {
    const source = readFileSync("src/components/head/ConfigScript.astro", "utf8");
    assert.match(source, /var cfg = window\.__JOE_CONFIG__\.raw/);
    assert.match(source, /var mode = cfg\.themeMode/);
    assert.match(source, /cfg\.lightTimeScope/);
    assert.match(source, /root\.setAttribute\("data-mode", mode\)/);
    assert.match(source, /root\.setAttribute\("data-color-scheme", mode\)/);
  });

  it("allows visitor switching only in the saved user mode", () => {
    const source = readFileSync("src/scripts/features/color-mode.ts", "utf8");
    assert.match(source, /const STORAGE_KEY = "joe-neo:color-mode"/);
    assert.match(source, /if \(getThemeConfig\(\)\.themeMode !== "user"\) return/);
    assert.match(source, /localStorage\.setItem\(STORAGE_KEY, mode\)/);
  });

  it("keeps the legacy general color mode as a fallback when appearance is unset", () => {
    assert.match(
      SERVER_CONFIG_FIELDS.themeMode,
      /theme\.config\.general\?\.color_mode/,
    );
  });
});
