import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const runtimeStartedAt = Date.now();
let runtimeStage = "process startup";
const originalConsoleLog = console.log.bind(console);
console.log = (...args) => originalConsoleLog(new Date().toISOString(), "+" + Math.round((Date.now() - runtimeStartedAt) / 1000) + "s", ...args);
const markStage = (stage) => { runtimeStage = stage; console.log("RUNTIME_STAGE", stage); };
const heartbeat = setInterval(() => console.log("RUNTIME_HEARTBEAT", JSON.stringify({ stage: runtimeStage, elapsedSeconds: Math.round((Date.now() - runtimeStartedAt) / 1000) })), 60000);
const watchdog = setTimeout(() => { console.error("RUNTIME_WATCHDOG_TIMEOUT", JSON.stringify({ stage: runtimeStage, elapsedSeconds: Math.round((Date.now() - runtimeStartedAt) / 1000) })); process.exit(124); }, 22 * 60 * 1000);
const baseUrl = (process.env.HALO_URL ?? "http://127.0.0.1:8090").replace(/\/$/, "");
const admin = process.env.HALO_ADMIN_USER ?? "joe-neo-ci";
const password = process.env.HALO_ADMIN_PASSWORD ?? "JoeNeoCI123!";
const zipPath = process.env.THEME_ZIP;
const pluginDir = process.env.PLUGIN_DIR ?? "artifacts/halo-2.28.1/plugins";
const reportPath = process.env.HALO_REPORT ?? "artifacts/halo-2.28.1/report.json";
const screenshotDir = process.env.HALO_SCREENSHOTS ?? "artifacts/halo-2.28.1/screenshots";
const expectPluginFragmentLayout = process.env.EXPECT_PLUGIN_FRAGMENT_LAYOUT === "true";
const enableRssFixture = process.env.ENABLE_RSS_FIXTURE === "true";
const enableInteractionFixtures = process.env.ENABLE_INTERACTION_FIXTURES === "true";
const rssFeedUrl = process.env.RSS_FEED_URL;
const themeName = process.env.THEME_NAME ?? "theme-joe-neo";
const themeBase = "/themes/" + themeName;

if (!zipPath) throw new Error("THEME_ZIP must point to the built Joe Next theme ZIP");

const auth = "Basic " + Buffer.from(`${admin}:${password}`).toString("base64");
const apiBase = baseUrl + "/apis/api.console.halo.run/v1alpha1";
const extensionApiBase = baseUrl + "/apis/content.halo.run/v1alpha1";
const request = async (url, options = {}) => {
  const response = await fetch(url, { ...options, signal: options.signal ?? AbortSignal.timeout(30_000) });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`${options.method ?? "GET"} ${url} returned ${response.status}: ${body.slice(0, 3000)}`);
  }
  if (!body) return { response, data: null };
  try {
    return { response, data: JSON.parse(body) };
  } catch {
    return { response, data: body };
  }
};
const adminRequest = (path, options = {}) =>
  request(apiBase + path, {
    ...options,
    headers: {
      Authorization: auth,
      Accept: "application/json",
      ...(options.headers ?? {}),
    },
  });
const createExtension = (collection, resource) =>
  request(extensionApiBase + "/" + collection, {
    method: "POST",
    headers: {
      Authorization: auth,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(resource),
  });
const createResource = (group, version, collection, resource) =>
  request(baseUrl + "/apis/" + group + "/" + version + "/" + collection, {
    method: "POST",
    headers: {
      Authorization: auth,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(resource),
  });
const installPlugin = async (name, filename, version) => {
  const jar = await readFile(path.join(pluginDir, filename));
  const pluginList = await adminRequest("/plugins?page=0&size=100");
  const existingPlugin = (pluginList.data?.items ?? []).find((plugin) => plugin.metadata?.name === name);
  let installedPlugin;
  if (existingPlugin?.spec?.version === version) {
    installedPlugin = { data: existingPlugin };
    console.log("Using preinstalled pinned plugin:", name, version);
  } else {
    const form = new FormData();
    form.append("file", new Blob([jar], { type: "application/java-archive" }), filename);
    if (existingPlugin) {
      const suffix = "/" + "up" + "grade";
      installedPlugin = await adminRequest("/plugins/" + encodeURIComponent(name) + suffix, { method: "POST", body: form, signal: AbortSignal.timeout(120_000) });
      console.log("Replaced preinstalled plugin version:", name, existingPlugin.spec?.version, "->", version);
    } else {
      installedPlugin = await adminRequest("/plugins/install", { method: "POST", body: form });
      console.log("Installed pinned plugin:", name, version);
    }
  }
  assert.equal(installedPlugin.data?.metadata?.name, name, "Halo installed an unexpected plugin");
  assert.equal(installedPlugin.data?.spec?.version, version, "Plugin version does not match the pinned test version: " + name);
  let stateResult;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      stateResult = await adminRequest("/plugins/" + encodeURIComponent(name) + "/plugin" + "-" + "state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enable: true, async: false }),
        signal: AbortSignal.timeout(120_000),
      });
      break;
    } catch (error) {
      const isConflict = String(error).includes("returned 409");
      if (!isConflict || attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  assert.equal(stateResult?.data?.metadata?.name, name, "Halo did not enable plugin " + name);
  assert.equal(stateResult?.data?.spec?.enabled, true, "Plugin is not enabled after state update: " + name);
  console.log("Installed and enabled plugin:", name);
};
const waitForApi = async (urlPath) => {
  const deadline = Date.now() + 60_000;
  let lastStatus = 0;
  while (Date.now() < deadline) {
    const response = await fetch(baseUrl + urlPath, {
      headers: { Authorization: auth, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    lastStatus = response.status;
    if (response.ok) return;
    if (![404, 503].includes(response.status)) {
      throw new Error("Plugin API " + urlPath + " returned unexpected HTTP " + response.status + ": " + (await response.text()).slice(0, 1200));
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("Plugin API did not become ready: " + urlPath + " (last HTTP " + lastStatus + ")");
};

const waitForHalo = async () => {
  const deadline = Date.now() + 180_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl + "/system/setup", { headers: { Accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(5_000) });
      if (response.status === 200 || response.status === 302 || response.status === 303) return response.status;
      lastError = new Error(`Unexpected setup readiness status: ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`Halo 2.28.1 did not become ready: ${lastError}`);
};

markStage("Halo readiness and initial setup");
console.log("Waiting for isolated Halo 2.28.1 setup endpoint...");
const readinessStatus = await waitForHalo();
console.log("Halo is ready; setup page HTTP status:", readinessStatus);
if (readinessStatus === 200) {
  const setup = new URLSearchParams({
    username: admin,
    password,
    email: "joe-neo-ci@example.test",
    siteTitle: "Joe Neo Halo 2.28.1 Integration",
    language: "zh-CN",
    externalUrl: baseUrl,
  });
  const setupResponse = await fetch(baseUrl + "/system/setup", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: setup,
    redirect: "manual",
  });
  assert.ok(
    [204, 302, 303].includes(setupResponse.status),
    `Halo setup failed with HTTP ${setupResponse.status}: ${(await setupResponse.text()).slice(0, 2000)}`,
  );
}

markStage("install and activate Joe Neo theme");
const zip = await readFile(zipPath);
const form = new FormData();
form.append("file", new Blob([zip], { type: "application/zip" }), path.basename(zipPath));
const installed = await adminRequest("/themes/install", { method: "POST", body: form });
assert.equal(installed.data?.metadata?.name, themeName, "Halo installed a different theme package");
console.log("Theme installed:", installed.data.metadata.name);

await adminRequest(themeBase + "/activation", { method: "PUT" });
let active = null;
const activationDeadline = Date.now() + 30_000;
while (Date.now() < activationDeadline) {
  active = await adminRequest("/themes/-/activation");
  if (active.data?.metadata?.name === themeName) break;
  await new Promise((resolve) => setTimeout(resolve, 750));
}
assert.equal(active?.data?.metadata?.name, themeName, "Theme activation did not converge within 30 seconds");
console.log("Theme activated:", active.data.metadata.name);

const setting = await adminRequest(themeBase + "/setting");
assert.ok(setting.data, "Halo did not return the installed theme setting definition");
const themeJsonConfig = await adminRequest(themeBase + "/json-config");
assert.ok(themeJsonConfig.data && typeof themeJsonConfig.data === "object", "Halo did not return the theme JSON config");
const configBeforeSave = structuredClone(themeJsonConfig.data);
await adminRequest(themeBase + "/json-config", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(configBeforeSave),
});
const configAfterSave = await adminRequest(themeBase + "/json-config");
assert.deepEqual(configAfterSave.data, configBeforeSave, "Theme JSON config did not round-trip through Halo save API");

// Change a real theme setting, verify persistence and front-end CSS, then restore the exact original config.
const changedContentWidth = 1427;
const changedThemeConfig = structuredClone(configBeforeSave);
changedThemeConfig.appearance ??= {};
changedThemeConfig.appearance.content_width = changedContentWidth;
// Keep the homepage fixture focused on the content layout (no hero spacer),
// and provide real featured cards so their grid and transition into the list are rendered.
changedThemeConfig.home ??= {};
changedThemeConfig.home.hero = false;
changedThemeConfig.home.featured = true;
changedThemeConfig.home.featured_title = "精选推荐";
changedThemeConfig.home.featured_items = [
  { source: "custom", custom: { title: "设计与灵感", subtitle: "精选内容测试卡片", url: "/categories/joe-neo-ci-category", image: "" } },
  { source: "custom", custom: { title: "开发与技术", subtitle: "精选内容测试卡片", url: "/categories/joe-neo-ci-category", image: "" } },
  { source: "custom", custom: { title: "生活记录", subtitle: "精选内容测试卡片", url: "/categories/joe-neo-ci-category", image: "" } },
  { source: "custom", custom: { title: "项目归档", subtitle: "精选内容测试卡片", url: "/categories/joe-neo-ci-category", image: "" } },
];
changedThemeConfig.post ??= {};
changedThemeConfig.post.comments = true;
changedThemeConfig.post.meta = true;
changedThemeConfig.post.toc = true;
changedThemeConfig.post.toc_mobile = true;
changedThemeConfig.post.related_cards = true;
changedThemeConfig.post.progress = true;
changedThemeConfig.post.copyable = true;
changedThemeConfig.post.header_style = "classic";
changedThemeConfig.post.meta = true;
changedThemeConfig.post.copy_notice = true;
changedThemeConfig.post.copy_notice_text = "\n\n本文标题：{postTitle}\n作者：{postAuthor}\n链接：{postUrl}";
changedThemeConfig.share ??= {};
changedThemeConfig.share.donate = true;
changedThemeConfig.share.donate_alipay = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
changedThemeConfig.share.donate_wechat = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
changedThemeConfig.share.enabled = true;
changedThemeConfig.share.link = true;
changedThemeConfig.share.poster = false;
changedThemeConfig.share.link_template = "文章：{postTitle}\n作者：{postAuthor}\n地址：{postUrl}";
// Enable representative footer content in the isolated Halo fixture so screenshots
// cover the expanded information layer, not only the copyright bar.
changedThemeConfig.footer ??= {};
changedThemeConfig.footer.enabled = true;
changedThemeConfig.footer.uptime = true;
changedThemeConfig.footer.anniversary = true;
changedThemeConfig.footer.anniversary_years = 10;
changedThemeConfig.footer.anniversary_label = "十年之约";
changedThemeConfig.footer.nav = true;
changedThemeConfig.footer.nav_social = false;
changedThemeConfig.footer.nav_groups = [
  {
    title: "站点导航",
    links: [
      { name: "文章归档", url: "/archives" },
      { name: "全部分类", url: "/categories" },
      { name: "全部标签", url: "/tags" },
    ],
  },
  {
    title: "相关项目",
    links: [
      { name: "Halo", url: "https://www.halo.run/" },
      { name: "Joe Neo", url: "https://github.com/oceansuc/halo-theme-joe-neo" },
    ],
  },
];
await adminRequest(themeBase + "/json-config", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(changedThemeConfig),
});
const changedThemeConfigReadback = await adminRequest(themeBase + "/json-config");
assert.deepEqual(changedThemeConfigReadback.data, changedThemeConfig, "Changed theme setting did not persist");

console.log("Theme setting changed and saved: appearance.content_width =", changedContentWidth);

markStage("Halo admin settings UI save and reload regression");
// Exercise the actual Halo 2.28.1 console form (not only its JSON-config API).
// The page is opened in a fresh authenticated browser context; after each submit,
// the persisted server config and a newly loaded public page are checked.
await mkdir(screenshotDir, { recursive: true });
const settingsBrowser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
try {
  const settingsContext = await settingsBrowser.newContext({
    viewport: { width: 1440, height: 1000 },
    extraHTTPHeaders: { Authorization: auth },
  });
  const settingsPage = await settingsContext.newPage();
  settingsPage.setDefaultTimeout(15_000);
  const settingsUrl = baseUrl + "/console/theme/settings/appearance?theme=" + encodeURIComponent(themeName);
  await settingsPage.goto(settingsUrl, { waitUntil: "domcontentloaded", timeout: 45_000 });
  // Halo 2.28.1 renders color_mode as a readonly combobox with a popper list,
  // not as a native select. Drive the real accessible control and its options.
  const modeField = settingsPage.getByRole("combobox", { name: "颜色模式" });
  await modeField.waitFor({ state: "visible", timeout: 20_000 });
  assert.equal(await modeField.count(), 1, "Halo admin appearance form did not expose a unique color_mode combobox");
  const saveButton = settingsPage.getByRole("button", { name: /保存|save/i }).last();
  assert.equal(await saveButton.count(), 1, "Halo admin theme settings save button was not found");

  const saveThroughAdmin = async (mode, hours) => {
    const optionLabels = { dark: ["深色", "暗黑"], auto: ["自动"], user: ["访客切换", "用户模式"] };
    await modeField.click();
    const optionList = settingsPage.locator('[role="option"]');
    await optionList.first().waitFor({ state: "visible", timeout: 10_000 });
    const expandedOptions = await optionList.evaluateAll((options) => options.map((option, index) => ({
      index,
      text: (option.innerText || option.textContent || "").trim(),
      role: option.getAttribute("role"),
      ariaSelected: option.getAttribute("aria-selected"),
      dataValue: option.getAttribute("data-value"),
      className: typeof option.className === "string" ? option.className : "",
    })));
    const expandedState = await modeField.evaluate((field) => ({
      tagName: field.tagName,
      value: "value" in field ? field.value : "",
      text: field.textContent?.trim() ?? "",
      ariaLabel: field.getAttribute("aria-label"),
      ariaExpanded: field.getAttribute("aria-expanded"),
      ariaControls: field.getAttribute("aria-controls"),
      outerHTML: field.outerHTML,
    }));
    await settingsPage.screenshot({ path: path.join(screenshotDir, `admin-color-mode-${mode}-options.png`), fullPage: true });
    console.log("Halo color mode dropdown expanded:", JSON.stringify({ mode, expandedState, expandedOptions }));
    const expectedLabels = optionLabels[mode];
    const matchingOptions = expandedOptions.filter((item) =>
      expectedLabels.some((label) => item.text.toLowerCase().includes(label.toLowerCase()))
    );
    assert.equal(
      matchingOptions.length,
      1,
      `Expected one actual Halo option for ${mode}; found ${matchingOptions.length}. Options: ${JSON.stringify(expandedOptions)}`,
    );
    const option = optionList.nth(matchingOptions[0].index);
    await option.click();
    const selectedLabel = matchingOptions[0].text;
    // Halo's readonly combobox input intentionally keeps value="" after selection.
    // Verify the component's actual selected option state instead of input.value.
    await modeField.click();
    const selectedOptions = await optionList.evaluateAll((options) => options.map((item, index) => ({
      index,
      text: (item.innerText || item.textContent || "").trim(),
      ariaSelected: item.getAttribute("aria-selected"),
      className: typeof item.className === "string" ? item.className : "",
    })).filter((item) => item.ariaSelected === "true"));
    const selectedState = await modeField.evaluate((field) => ({
      tagName: field.tagName,
      value: "value" in field ? field.value : "",
      ariaLabel: field.getAttribute("aria-label"),
      ariaExpanded: field.getAttribute("aria-expanded"),
      ariaControls: field.getAttribute("aria-controls"),
    }));
    console.log("Halo color mode option selected:", JSON.stringify({ mode, selectedLabel, selectedState, selectedOptions }));
    assert.equal(selectedOptions.length, 1, "Halo should expose exactly one selected color mode option: " + JSON.stringify(selectedOptions));
    assert.equal(selectedOptions[0].text, selectedLabel, "Halo selected option does not match requested mode");
    await modeField.click();
    if (mode === "auto") {
      const hoursField = settingsPage.locator("#light_hours");
      await hoursField.waitFor({ state: "visible", timeout: 10_000 });
      await hoursField.fill(hours);
    }
    await saveButton.click();
    await settingsPage.getByText(/保存成功|saved successfully/i).waitFor({ state: "visible", timeout: 10_000 }).catch(async () => {
      // Halo toast wording varies by locale; the persisted API readback is authoritative.
      await settingsPage.waitForTimeout(500);
    });
    const readback = await adminRequest(themeBase + "/json-config");
    assert.equal(readback.data?.appearance?.color_mode, mode, "Halo admin form did not persist color_mode=" + mode);
    if (mode === "auto") {
      assert.equal(readback.data?.appearance?.light_hours, hours, "Halo admin form did not persist light_hours");
    }
    const publicPage = await settingsContext.newPage();
    await publicPage.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
    const firstPaint = await publicPage.evaluate(() => ({
      mode: document.documentElement.getAttribute("data-mode"),
      colorScheme: document.documentElement.getAttribute("data-color-scheme"),
      configMode: window.__JOE_CONFIG__?.raw?.themeMode,
      lightTimeScope: window.__JOE_CONFIG__?.raw?.lightTimeScope,
    }));
    assert.equal(firstPaint.configMode, mode, "Fresh page did not receive saved theme mode " + mode);
    assert.ok(["light", "dark"].includes(firstPaint.mode), "Fresh page did not apply a valid color mode");
    assert.equal(firstPaint.colorScheme, firstPaint.mode, "First-paint color scheme and mode diverged");
    if (mode === "auto") assert.equal(firstPaint.lightTimeScope, hours, "Fresh page did not receive saved auto-mode hours");
    if (mode === "dark") assert.equal(firstPaint.mode, "dark", "Fixed dark mode was not applied on first paint");
    await publicPage.close();
    console.log("Halo admin settings save/reload passed:", JSON.stringify({ mode, hours: mode === "auto" ? hours : undefined, firstPaint }));
  };

  await saveThroughAdmin("dark", "");
  await saveThroughAdmin("auto", "6:30~18:30");
  await saveThroughAdmin("user", "");

  // Verify the theme-owned Studio route and its real Halo config read/write loop.
  const studioBefore = await adminRequest(themeBase + "/json-config");
  const studioPage = await settingsContext.newPage();
  await studioPage.goto(baseUrl + "/console/theme/joe-neo-studio", {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
  await studioPage.getByRole("heading", { name: "主题工作台" }).waitFor({ state: "visible", timeout: 20_000 });
  await studioPage.getByText("已连接 Halo 主题配置").waitFor({ state: "visible", timeout: 10_000 });
  assert.equal(
    Number(await studioPage.locator("#studio-width").inputValue()),
    Number(studioBefore.data?.appearance?.content_width ?? 1320),
    "Joe Neo Studio did not load the persisted content width",
  );
  await studioPage.screenshot({ path: path.join(screenshotDir, "joe-neo-studio.png"), fullPage: true });
  await studioPage.getByRole("button", { name: "保存外观设置" }).click();
  await studioPage.getByText("设置已保存，并已从 Halo 重新读取确认。").waitFor({ state: "visible", timeout: 15_000 });
  const studioAfter = await adminRequest(themeBase + "/json-config");
  const unrelatedBefore = Object.fromEntries(Object.entries(studioBefore.data).filter(([key]) => key !== "appearance"));
  const unrelatedAfter = Object.fromEntries(Object.entries(studioAfter.data).filter(([key]) => key !== "appearance"));
  assert.deepEqual(unrelatedAfter, unrelatedBefore, "Joe Neo Studio save overwrote unrelated theme setting groups");
  assert.equal(
    Number(studioAfter.data?.appearance?.content_width),
    Number(studioBefore.data?.appearance?.content_width ?? 1320),
    "Joe Neo Studio changed content width without user input",
  );
  console.log("Joe Neo Studio route and config save/readback passed");
  await studioPage.close();
  await settingsContext.close();
} finally {
  await settingsBrowser.close();
}

// The settings-only job must restore the exact original config. The full runtime
// job must restore its prepared fixture config so later page checks retain the
// non-default content width and article interaction settings.
const postAdminRestoreConfig = process.env.SETTINGS_ONLY === "true" ? configBeforeSave : changedThemeConfig;
await adminRequest(themeBase + "/json-config", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(postAdminRestoreConfig),
});
const adminRestoredThemeConfig = await adminRequest(themeBase + "/json-config");
assert.deepEqual(adminRestoredThemeConfig.data, postAdminRestoreConfig, "Theme config was not restored to the expected runtime baseline after admin UI regression");
console.log("Restored expected theme config after admin UI regression");

if (process.env.SETTINGS_ONLY === "true") {
  console.log("Settings-only runtime completed; skipping frontend/plugin regression by request.");
  process.exit(0);
}


markStage("install and enable pinned Halo plugins");
// Plugin versions are pinned and their JAR checksums are verified by the workflow.
await installPlugin("PluginLinks", "plugin-links-2.6.0.jar", "2.6.0");
await installPlugin("PluginMoments", "plugin-moments-1.20.1.jar", "1.20.1");
await installPlugin("PluginPhotos", "plugin-photos-2.2.1.jar", "2.2.1");
await installPlugin("PluginSearchWidget", "plugin-search-widget-1.8.0.jar", "1.8.0");
await installPlugin("PluginCommentWidget", "plugin-comment-widget-3.6.0.jar", "3.6.0");

if (enableInteractionFixtures) {
  // Halo's global comment setting must be enabled before the theme dialect exposes halo-comment.
  const systemConfigApiBase = baseUrl + "/apis/console.api.halo.run/v1alpha1";
  const systemCommentUrl = systemConfigApiBase + "/systemconfigs/comment";
  const systemCommentHeaders = { Authorization: auth, Accept: "application/json", "Content-Type": "application/json" };
  const commentSystemConfig = await request(systemCommentUrl, { headers: systemCommentHeaders });
  const enabledCommentSystemConfig = { ...(commentSystemConfig.data ?? {}), enable: true, systemUserOnly: false };
  await request(systemCommentUrl, {
    method: "PUT",
    headers: systemCommentHeaders,
    body: JSON.stringify(enabledCommentSystemConfig),
  });
  let commentSystemReadback = null;
  const commentSystemDeadline = Date.now() + 15_000;
  while (Date.now() < commentSystemDeadline) {
    commentSystemReadback = await request(systemCommentUrl, { headers: systemCommentHeaders });
    if (commentSystemReadback.data?.enable === true) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.equal(commentSystemReadback.data?.enable, true, "Halo global comment setting did not persist");
  console.log("Halo global comment setting enabled for temporary runtime regression");
}

if (enableRssFixture) {
  assert.ok(rssFeedUrl, "RSS_FEED_URL is required when ENABLE_RSS_FIXTURE=true");
  const pluginLinksConfig = await adminRequest("/plugins/PluginLinks/json-config");
  const pluginLinksConfigChanged = structuredClone(pluginLinksConfig.data ?? {});
  pluginLinksConfigChanged.rss ??= {};
  pluginLinksConfigChanged.rss.publicEnabled = true;
  await adminRequest("/plugins/PluginLinks/json-config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pluginLinksConfigChanged),
  });
  const pluginLinksConfigReadback = await adminRequest("/plugins/PluginLinks/json-config");
  assert.equal(pluginLinksConfigReadback.data?.rss?.publicEnabled, true, "PluginLinks public RSS setting did not persist");
  console.log("PluginLinks public RSS enabled");
}
await waitForApi("/apis/core.halo.run/v1alpha1/linkgroups?page=0&size=1");
await waitForApi("/apis/moment.halo.run/v1alpha1/moments?page=0&size=1");
await waitForApi("/apis/core.halo.run/v1alpha1/photogroups?page=0&size=1");

// Halo console list endpoints wrap resources in post/page fields.
const createContent = async ({ kind, name, title, slug, text, template, categories, tags, contentHtml, owner = admin }) => {
  const isPost = kind === "Post";
  const collection = isPost ? "posts" : "singlepages";
  const resource = {
    apiVersion: "content.halo.run/v1alpha1",
    kind,
    metadata: { name },
    spec: {
      allowComment: true,
      deleted: false,
      excerpt: { autoGenerate: true },
      pinned: false,
      priority: 0,
      publish: false,
      publishTime: new Date().toISOString(),
      slug,
      title,
      visible: "PUBLIC",
      owner,
      ...(categories?.length ? { categories } : {}),
      ...(tags?.length ? { tags } : {}),
      ...(template ? { template } : {}),
    },
  };
  const body = {
    content: { content: contentHtml ?? `<p>${text}</p>`, raw: contentHtml ?? `<p>${text}</p>`, rawType: "HTML" },
    [isPost ? "post" : "page"]: resource,
  };
  await adminRequest(`/${collection}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await adminRequest(`/${collection}/${name}/publish`, { method: "PUT" });

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const listed = await adminRequest("/" + collection + "?page=0&size=30&keyword=" + encodeURIComponent(title));
    const items = listed.data?.items ?? [];
    const match = items.map((item) => (isPost ? item.post : item.page)).find((resource) => resource?.metadata?.name === name);
    if (match?.status?.phase === "PUBLISHED") {
      const permalink = match.status.permalink;
      return permalink ? new URL(permalink, baseUrl).pathname : `/${slug}`;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error(`Halo did not publish ${kind} ${name} within 60 seconds`);
};

const category = {
  apiVersion: "content.halo.run/v1alpha1",
  kind: "Category",
  metadata: { name: "joe-neo-ci-category" },
  spec: { displayName: "Joe Neo CI Category", slug: "joe-neo-ci-category", description: "Halo integration fixture.", priority: 0 },
};
const tag = {
  apiVersion: "content.halo.run/v1alpha1",
  kind: "Tag",
  metadata: { name: "joe-neo-ci-tag" },
  spec: { displayName: "Joe Neo CI Tag", slug: "joe-neo-ci-tag", description: "Halo integration fixture.", color: "#336699" },
};
markStage("create content, taxonomy, and plugin fixtures");
await createExtension("categories", category);
await createExtension("tags", tag);
console.log("Created taxonomy fixtures:", category.metadata.name, tag.metadata.name);

// Run the true empty-content boundary before creating any other posts. Halo's fresh
// installation may contain a starter article, so remove pre-existing posts first; otherwise
// RelatedPosts correctly uses that starter article as a filler card and the fixture is not empty.
const preExistingPosts = await adminRequest("/posts?page=0&size=100");
for (const item of preExistingPosts.data?.items ?? []) {
  const existingPost = item.post;
  if (existingPost?.metadata?.name) {
    await request(extensionApiBase + "/posts/" + encodeURIComponent(existingPost.metadata.name), {
      method: "DELETE",
      headers: { Authorization: auth, Accept: "application/json" },
    });
  }
}
let remainingPosts;
for (let attempt = 0; attempt < 30; attempt += 1) {
  remainingPosts = await adminRequest("/posts?page=0&size=100");
  if ((remainingPosts.data?.items ?? []).length === 0) break;
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
const remainingPostNames = (remainingPosts.data?.items ?? []).map((item) => item.post?.metadata?.name).filter(Boolean);
assert.equal(remainingPostNames.length, 0, "Runtime empty-content fixture requires a clean post collection; remaining posts: " + remainingPostNames.join(", "));
const ownerlessPostPath = await createContent({
  kind: "Post",
  name: "joe-neo-ownerless-post",
  title: "Joe Neo Ownerless Article Fixture",
  slug: "joe-neo-ownerless-post",
  text: "Runtime boundary fixture with an unresolved owner and no related posts.",
  owner: "joe-neo-missing-author",
});
const ownerlessListed = await adminRequest("/posts?page=0&size=30&keyword=" + encodeURIComponent("Joe Neo Ownerless Article Fixture"));
const ownerlessResource = (ownerlessListed.data?.items ?? []).map((item) => item.post).find((item) => item?.metadata?.name === "joe-neo-ownerless-post");
assert.ok(ownerlessResource, "Halo did not return the ownerless boundary post");
assert.equal(ownerlessResource.spec?.owner, "joe-neo-missing-author", "Halo did not preserve the unresolved owner reference for the missing-author boundary post");
markStage("missing author and empty related-content boundary regression");
const boundaryBrowser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const boundaryPage = await boundaryBrowser.newPage({ viewport: { width: 1440, height: 1000 } });
await boundaryPage.goto(baseUrl + ownerlessPostPath, { waitUntil: "domcontentloaded", timeout: 45_000 });
await boundaryPage.locator(".joe_detail__title").waitFor({ state: "visible", timeout: 15_000 });
await boundaryPage.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
const ownerlessBoundary = await boundaryPage.evaluate(() => ({
  title: document.querySelector(".joe_detail__title")?.textContent?.trim() ?? null,
  authorCount: document.querySelectorAll(".joe_detail__count .author").length,
  avatarCount: document.querySelectorAll(".joe_detail__count .avatar").length,
  copyrightAuthorRows: [...document.querySelectorAll(".joe_detail__copyright .item")].filter((item) => item.textContent?.includes("版权归属")).length,
  copyrightPresent: Boolean(document.querySelector(".joe_detail__copyright")),
  navigationCount: document.querySelectorAll(".joe_post__pagination-item").length,
  emptyNavigationCount: document.querySelectorAll(".joe_post__pagination-item.is-empty").length,
  previousLinkCount: document.querySelectorAll(".joe_post__pagination-item.prev a").length,
  nextLinkCount: document.querySelectorAll(".joe_post__pagination-item.next a").length,
  immersiveHeroCount: document.querySelectorAll(".joe_post_hero").length,
  relatedSectionCount: document.querySelectorAll(".joe_related").length,
  relatedCardCount: document.querySelectorAll(".joe_related__list > li").length,
}));
assert.equal(ownerlessBoundary.authorCount, 0, "Ownerless article must not render author metadata");
assert.equal(ownerlessBoundary.avatarCount, 0, "Ownerless article must not render an author avatar");
assert.equal(ownerlessBoundary.copyrightAuthorRows, 0, "Ownerless article must not render a copyright owner row");
assert.equal(ownerlessBoundary.copyrightPresent, true, "Ownerless article must retain the non-author copyright information");
assert.equal(ownerlessBoundary.navigationCount, 2, "An isolated article must retain both navigation positions");
assert.equal(ownerlessBoundary.emptyNavigationCount, 2, "An isolated article must show empty states for both missing neighbors");
assert.equal(ownerlessBoundary.previousLinkCount, 0, "An isolated article must not render a previous-post link");
assert.equal(ownerlessBoundary.nextLinkCount, 0, "An isolated article must not render a next-post link");
assert.equal(ownerlessBoundary.immersiveHeroCount, 0, "An article without a cover must not render an immersive hero");
assert.equal(ownerlessBoundary.relatedSectionCount, 0, "Article with no related or filler posts must not render the related section");
assert.equal(ownerlessBoundary.relatedCardCount, 0, "Article with no related or filler posts must not render related cards");
await boundaryPage.screenshot({ path: path.join(screenshotDir, "article-ownerless-no-related.png"), fullPage: true });
await boundaryBrowser.close();
console.log("Ownerless and no-related article runtime boundary regression passed:", JSON.stringify(ownerlessBoundary));

const postPath = await createContent({
  kind: "Post",
  name: "joe-neo-smoke-post",
  title: "Joe Neo Halo 2.28.1 Smoke Post",
  slug: "joe-neo-smoke-post",
  text: "Joe Neo article template smoke test.",
  contentHtml: `<h2>阅读体验回归</h2><p>用于验证文章目录、正文排版与媒体响应式行为。</p><h3>嵌入内容</h3><p>长链接测试：https://example.test/this-is-a-long-article-link-that-should-wrap-within-the-reading-column/without-causing-horizontal-overflow</p><table><thead><tr><th>字段</th><th>说明</th><th>来源</th><th>状态</th><th>标记</th><th>附注</th></tr></thead><tbody><tr><td style="white-space:nowrap">文章正文内容</td><td style="white-space:nowrap">Halo 原生内容渲染</td><td style="white-space:nowrap">Runtime Fixture</td><td style="white-space:nowrap">正常</td><td style="white-space:nowrap">Responsive</td><td style="white-space:nowrap">横向滚动测试</td></tr></tbody></table><pre><code class="language-text">A very long code line used to verify horizontal scrolling inside a code block without expanding the page viewport. A very long code line used to verify horizontal scrolling inside a code block without expanding the page viewport. A very long code line used to verify horizontal scrolling inside a code block without expanding the page viewport.</code></pre>`,
  categories: [category.metadata.name],
  tags: [tag.metadata.name],
});
console.log("Published smoke post:", postPath);

const sparsePostPath = await createContent({
  kind: "Post",
  name: "joe-neo-sparse-post",
  title: "Joe Neo Sparse Article Fixture",
  slug: "joe-neo-sparse-post",
  text: "Minimal article without category, tags, or cover metadata.",
});
console.log("Published sparse article fixture:", sparsePostPath);

const linkGroup = { apiVersion: "core.halo.run/v1alpha1", kind: "LinkGroup", metadata: { name: "joe-neo-ci-link-group" }, spec: { displayName: "Joe Neo CI Links", priority: 0 } };
const link = {
  apiVersion: "core.halo.run/v1alpha1",
  kind: "Link",
  metadata: { name: "joe-neo-ci-link" },
  spec: {
    url: "https://example.test/",
    displayName: "Joe Neo CI Link",
    description: "PluginLinks Finder runtime fixture.",
    groupName: linkGroup.metadata.name,
    priority: 0,
    ...(enableRssFixture ? { rss: { enabled: true, feedUrls: [rssFeedUrl] } } : {}),
  },
};
await createResource("core.halo.run", "v1alpha1", "linkgroups", linkGroup);
await createResource("core.halo.run", "v1alpha1", "links", link);
let rssRefreshReport = null;
if (enableRssFixture) {
  const linkFeedApiBase = baseUrl + "/apis/console.api.link.halo.run/v1alpha1";
  const linkFeedApiHeaders = { Authorization: auth, Accept: "application/json" };
  const refreshed = await request(linkFeedApiBase + "/links/joe-neo-ci-link/rss/refresh", {
    method: "POST",
    headers: linkFeedApiHeaders,
  });
  rssRefreshReport = refreshed.data;
  assert.ok(Number(refreshed.data?.fetchedItemCount ?? 0) >= 1, "PluginLinks did not fetch an RSS item");
  const publicFeedUrl = linkFeedApiBase + "/rss/items?linkName=joe-neo-ci-link&limit=10";
  let publicItems = null;
  let publicFeedItems = [];
  let publicFeedError = null;
  const publicFeedDeadline = Date.now() + 30_000;
  while (Date.now() < publicFeedDeadline) {
    try {
      publicItems = await request(publicFeedUrl, { headers: linkFeedApiHeaders });
      publicFeedItems = publicItems.data?.items ?? [];
      if (publicFeedItems.some((item) => item.title === "Joe Neo RSS Fixture Article")) break;
    } catch (error) {
      publicFeedError = String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  assert.ok(publicFeedItems.some((item) => item.title === "Joe Neo RSS Fixture Article"), "Public PluginLinks feed API did not return the fixture article: " + (publicFeedError ?? JSON.stringify(publicItems?.data)));
  console.log("PluginLinks fetched and exposed RSS fixture article");
}

const moment = { apiVersion: "moment.halo.run/v1alpha1", kind: "Moment", metadata: { name: "joe-neo-ci-moment" }, spec: { content: { raw: "Joe Neo moment detail runtime fragment fixture.", html: "<p>Joe Neo moment detail runtime fragment fixture.</p>", medium: [] }, releaseTime: new Date().toISOString(), visible: "PUBLIC", owner: admin, tags: [], approved: true, approvedTime: new Date().toISOString() } };
await createResource("moment.halo.run", "v1alpha1", "moments", moment);

const photoGroup = { apiVersion: "core.halo.run/v1alpha1", kind: "PhotoGroup", metadata: { name: "joe-neo-ci-photo-group" }, spec: { displayName: "Joe Neo CI Photos", priority: 0 } };
const photo = { apiVersion: "core.halo.run/v1alpha1", kind: "Photo", metadata: { name: "joe-neo-ci-photo" }, spec: { displayName: "Joe Neo CI Photo", description: "PluginPhotos detail runtime fragment fixture.", url: baseUrl + themeBase + "/assets/images/none.svg", cover: "", priority: 0, groupName: photoGroup.metadata.name, tags: [] } };
await createResource("core.halo.run", "v1alpha1", "photogroups", photoGroup);
await createResource("core.halo.run", "v1alpha1", "photos", photo);
console.log("Created plugin fixtures: Link, Moment, Photo");
const pagePath = await createContent({
  kind: "SinglePage",
  name: "joe-neo-smoke-page",
  title: "Joe Neo Halo 2.28.1 Smoke Page",
  slug: "joe-neo-smoke-page",
  text: "Joe Neo single page template smoke test.",
});
const customPages = [];
for (const item of [
  { name: "about", template: "page_about.html" },
  { name: "leaving", template: "page_leaving.html" },
  { name: "links", template: "page_links.html" },
  { name: "friends", template: "page_friends.html" },
]) {
  const page = await createContent({
    kind: "SinglePage",
    name: "joe-neo-smoke-" + item.name,
    title: "Joe Neo " + item.name + " custom template smoke test",
    slug: "joe-neo-smoke-" + item.name,
    template: item.template,
    text: "Joe Neo custom page template smoke test: " + item.template,
  });
  customPages.push({ name: item.name, path: page, template: item.template });
  console.log("Published custom page template", item.template, page);
}

await mkdir(screenshotDir, { recursive: true });
markStage("public page route and template regression");
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
const consoleErrors = [];
const themeAssetFailures = [];
const sameOriginHttpFailures = [];
const failedRequests = [];
const upvoteNetwork = { requests: [], responses: [], failures: [] };
const upvotePath = "/apis/api.halo.run/v1alpha1/trackers/upvote";
const expectedNotFoundPath = "/__joe_neo_halo_2_28_1_missing_route__";
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") {
    consoleErrors.push({ text: message.text(), location: message.location() });
  }
});
page.on("response", (response) => {
  const url = new URL(response.url());
  if (url.origin !== new URL(baseUrl).origin || response.status() < 400) return;
  if (url.pathname !== expectedNotFoundPath) {
    sameOriginHttpFailures.push({ status: response.status(), url: response.url(), method: response.request().method(), resourceType: response.request().resourceType() });
  }
  if (url.pathname.startsWith(themeBase + "/")) {
    themeAssetFailures.push({ status: response.status(), url: response.url() });
  }
});
page.on("request", (request) => {
  if (new URL(request.url()).pathname === upvotePath) {
    upvoteNetwork.requests.push({
      url: request.url(),
      method: request.method(),
      postData: request.postData(),
      isNavigationRequest: request.isNavigationRequest(),
      redirectedFrom: request.redirectedFrom()?.url() ?? null,
    });
  }
});
page.on("response", (response) => {
  if (new URL(response.url()).pathname === upvotePath) {
    upvoteNetwork.responses.push({
      url: response.url(),
      status: response.status(),
      method: response.request().method(),
      postData: response.request().postData(),
    });
  }
});
page.on("requestfailed", (request) => {
  const url = new URL(request.url());
  if (url.pathname === upvotePath) {
    upvoteNetwork.failures.push({
      url: request.url(),
      method: request.method(),
      postData: request.postData(),
      isNavigationRequest: request.isNavigationRequest(),
      redirectedFrom: request.redirectedFrom()?.url() ?? null,
      errorText: request.failure()?.errorText ?? null,
    });
  }
  if (url.origin === new URL(baseUrl).origin) {
    failedRequests.push({ url: request.url(), method: request.method(), resourceType: request.resourceType(), errorText: request.failure()?.errorText ?? null });
  }
});

const routes = [
  { name: "home", path: "/", expected: 200, screenshot: true },
  { name: "archives", path: "/archives", expected: 200 },
  { name: "categories", path: "/categories", expected: 200 },
  { name: "tags", path: "/tags", expected: 200 },
  { name: "links-plugin-page", path: "/links", expected: 200, containsText: "Joe Neo CI Link", fragmentLayout: expectPluginFragmentLayout, themeOverrideClass: expectPluginFragmentLayout ? null : "page-links" },
  { name: "moments-plugin-page", path: "/moments", expected: 200, containsText: "Joe Neo moment detail runtime fragment fixture.", fragmentLayout: expectPluginFragmentLayout, themeOverrideClass: expectPluginFragmentLayout ? null : "page-journals" },
  { name: "moment-plugin-detail", path: "/moments/joe-neo-ci-moment", expected: 200, containsText: "Joe Neo moment detail runtime fragment fixture.", fragmentLayout: expectPluginFragmentLayout, themeOverrideClass: expectPluginFragmentLayout ? null : "page-journals" },
  { name: "photos-plugin-page", path: "/photos", expected: 200, containsText: "Joe Neo CI Photo", fragmentLayout: expectPluginFragmentLayout, themeOverrideClass: expectPluginFragmentLayout ? null : "page-photos" },
  // Joe Next has no photo.html override; the detail route always comes from the plugin JAR.
  { name: "photo-plugin-detail", path: "/photos/joe-neo-ci-photo", expected: 200, containsText: "Joe Neo CI Photo", fragmentLayout: true },
  { name: "category-detail", path: "/categories/joe-neo-ci-category", expected: 200 },
  { name: "tag-detail", path: "/tags/joe-neo-ci-tag", expected: 200 },
  { name: "author-detail", path: "/authors/" + encodeURIComponent(admin), expected: 200 },
  { name: "post", path: postPath, expected: 200, screenshot: true },
  { name: "single-page", path: pagePath, expected: 200, screenshot: true },
  ...customPages.map((item) => ({ name: "custom-" + item.name, path: item.path, expected: 200, screenshot: item.name === "about", ...(item.name === "friends" && enableRssFixture ? { containsText: "Joe Neo RSS Fixture Article" } : {}) })),
  { name: "not-found", path: expectedNotFoundPath, expected: 404 },
];

const rendered = [];
for (const route of routes) {
  const response = await page.goto(baseUrl + route.path, { waitUntil: "domcontentloaded", timeout: 45_000 });
  const status = response?.status() ?? 0;
  const html = await page.content();
  assert.equal(status, route.expected, `${route.name} expected HTTP ${route.expected}, received ${status}`);
  if (route.containsText) {
    assert.ok(html.includes(route.containsText), route.name + " is missing expected plugin fixture content");
  }
  if (route.fragmentLayout) {
    assert.ok(html.includes('id="Joe"'), route.name + " did not render the shared Joe layout shell");
    assert.ok(html.includes("joe_plugin_page"), route.name + " did not render through layout.html fragment");
  }
  if (route.themeOverrideClass) {
    assert.ok(html.includes(route.themeOverrideClass), route.name + " did not use the expected Joe Next theme override template");
  }
  if (route.name === "post") {
    assert.ok(html.includes(`--content-max-width: ${changedContentWidth}px`), "Changed appearance.content_width did not affect the rendered post CSS");
  }
  assert.ok(
    !/TemplateInputException|Exception evaluating SpringEL|Error resolving template|Could not parse as expression|Internal Server Error/i.test(html),
    `${route.name} contains a Thymeleaf/template error`,
  );
  if (route.screenshot) {
    await page.screenshot({ path: path.join(screenshotDir, `${route.name}.png`), fullPage: true });
  }
  rendered.push({ name: route.name, path: route.path, status, title: await page.title() });
  console.log("Rendered", route.name, route.path, status);
}

// Capture the homepage at desktop, tablet and phone widths and guard against
// horizontal overflow. These screenshots complement (not replace) visual review.
for (const viewport of [
  { name: "home-tablet", width: 820, height: 1180 },
  { name: "home-mobile", width: 390, height: 844 },
]) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  const verticalSpacing = await page.evaluate(() => {
    const header = document.querySelector(".joe_header");
    const content = document.querySelector("#swup > .joe_container.joe_main_container.page-index");
    if (!header || !content) return null;
    return {
      headerBottom: Math.round(header.getBoundingClientRect().bottom),
      contentTop: Math.round(content.getBoundingClientRect().top),
      gap: Math.round(content.getBoundingClientRect().top - header.getBoundingClientRect().bottom),
    };
  });
  assert.ok(verticalSpacing && verticalSpacing.gap >= 0 && verticalSpacing.gap <= 48,
    "Homepage has excessive vertical whitespace below the header: " + JSON.stringify(verticalSpacing));
  const featuredLayout = await page.locator(".joe_index__hot-list.hotlist").evaluate((list) => {
    const listRect = list.getBoundingClientRect();
    const listStyle = getComputedStyle(list);
    const cards = [...list.querySelectorAll(":scope > .item")].map((card) => {
      const rect = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      const image = card.querySelector("img");
      const imageRect = image?.getBoundingClientRect();
      return {
        title: card.querySelector(".title")?.textContent?.trim() ?? "",
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        display: style.display,
        visibility: style.visibility,
        opacity: Number(style.opacity),
        imageWidth: Math.round(imageRect?.width ?? 0),
        imageHeight: Math.round(imageRect?.height ?? 0),
        insideList: rect.left >= listRect.left - 1 && rect.right <= listRect.right + 1 &&
          rect.top >= listRect.top - 1 && rect.bottom <= listRect.bottom + 1,
      };
    });
    return {
      display: listStyle.display,
      columns: listStyle.gridTemplateColumns,
      height: Math.round(listRect.height),
      clientHeight: list.clientHeight,
      scrollHeight: list.scrollHeight,
      cards,
    };
  });
  assert.equal(featuredLayout.cards.length, 4,
    "Homepage should render all four featured fixture cards");
  assert.ok(featuredLayout.cards.every((card) =>
    card.width > 0 && card.height > 0 && card.display !== "none" &&
    card.visibility === "visible" && card.opacity > 0 &&
    card.imageWidth > 0 && card.imageHeight > 0 && card.insideList
  ), "Every featured card must be visibly laid out inside the featured list: " + JSON.stringify(featuredLayout));
  assert.ok(featuredLayout.scrollHeight <= featuredLayout.clientHeight + 1,
    "Featured list is clipping vertically overflowing cards: " + JSON.stringify(featuredLayout));
  console.log("Featured card visibility and layout", viewport.width, JSON.stringify(featuredLayout));
  assert.ok(
    dimensions.document <= viewport.width + 1 && dimensions.body <= viewport.width + 1,
    `Homepage overflows horizontally at ${viewport.width}px: ${JSON.stringify(dimensions)}`,
  );
  if (viewport.width <= 992) {
    assert.equal(await page.locator(".joe_aside:visible").count(), 0, "Homepage sidebar should be hidden at tablet/mobile widths");
  }
  await page.screenshot({ path: path.join(screenshotDir, viewport.name + ".png"), fullPage: true });
  console.log("Captured responsive homepage", viewport.name, dimensions);
}

// Exercise article embeds inside Halo's actual #post-inner content wrapper.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(baseUrl + postPath, { waitUntil: "domcontentloaded", timeout: 45_000 });
await page.locator(".joe_detail__title").waitFor({ state: "visible", timeout: 10_000 });
assert.equal(await page.locator(".joe_post_hero").count(), 0, "Joe6 classic article header should be the runtime default");
await page.locator(".joe_detail__article #post-inner").evaluate((root) => {
  const iframe = document.createElement("iframe");
  iframe.title = "Responsive article embed fixture";
  iframe.src = "about:blank";
  iframe.dataset.joeArticleEmbedFixture = "iframe";
  const video = document.createElement("video");
  video.controls = true;
  video.dataset.joeArticleEmbedFixture = "video";
  const mermaid = document.createElement("div");
  mermaid.className = "mermaid";
  mermaid.dataset.joeArticleDiagramFixture = "true";
  mermaid.textContent = "graph LR";
  const lead = document.createElement("p");
  lead.dataset.joeMediaLead = "true";
  lead.textContent = "媒体嵌入前的正文段落，用于核对段落与 iframe 之间的真实阅读节奏。";
  const betweenEmbeds = document.createElement("p");
  betweenEmbeds.dataset.joeMediaBetween = "true";
  betweenEmbeds.textContent = "iframe 之后继续一段正文，再进入视频媒体，避免把连续媒体误当成真实文章结构。";
  const beforeDiagram = document.createElement("p");
  beforeDiagram.dataset.joeMediaBeforeDiagram = "true";
  beforeDiagram.textContent = "视频之后的说明文字与下方 Mermaid 图表应保持一致的段落间距。";
  // 将媒体序列放进真实正文段落之间，而不是追加到文章末尾，验证连续阅读节奏。
  const insertionPoint = root.querySelector("table") ?? root.lastElementChild;
  if (insertionPoint) {
    insertionPoint.before(lead, iframe, betweenEmbeds, video, beforeDiagram, mermaid);
  } else {
    root.append(lead, iframe, betweenEmbeds, video, beforeDiagram, mermaid);
  }
});
const copyrightCopy = await page.locator(".joe_detail__article").evaluate((article) => {
  const paragraph = article.querySelector("#post-inner p");
  const range = document.createRange();
  range.selectNodeContents(paragraph);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  const clipboardData = new DataTransfer();
  const event = new ClipboardEvent("copy", { bubbles: true, cancelable: true, clipboardData });
  article.dispatchEvent(event);
  return { prevented: event.defaultPrevented, text: clipboardData.getData("text/plain") };
});
assert.equal(copyrightCopy.prevented, true, "Article copy should append the configured copyright notice");
assert.ok(copyrightCopy.text.includes("Joe Neo Halo 2.28.1 Smoke Post"), "Copyright template should resolve the immersive article title");
assert.ok(copyrightCopy.text.includes("Administrator"), "Copyright template should resolve the immersive article author");
assert.ok(copyrightCopy.text.includes(postPath), "Copyright template should resolve the current article URL");
await page.evaluate(() => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (value) => { window.__joeClipboardText = value; } },
  });
});
const shareLink = page.locator('.joe_detail__operate-share a.share-action[data-joe-share-link]').first();
await shareLink.evaluate((element) => element.click());
await page.waitForFunction(() => typeof window.__joeClipboardText === "string" && window.__joeClipboardText.length > 0);
const shareCopy = await page.evaluate(() => window.__joeClipboardText);
assert.ok(shareCopy.includes(postPath), "Share copy should resolve the current article URL");
const shikiBlock = page.locator(".joe_detail__article shiki-code-simple-variant").first();
await shikiBlock.hover();
const codeCopyButton = page.locator('shiki-code-simple-variant button[aria-label="Copy code"]').first();
await codeCopyButton.waitFor({ state: "visible", timeout: 10_000 });
await codeCopyButton.click();
await page.waitForFunction(() => typeof window.__joeClipboardText === "string" && window.__joeClipboardText.includes("A very long code line"));
const codeCopy = await page.evaluate(() => window.__joeClipboardText);
assert.ok(codeCopy.includes("A very long code line"), "Shiki copy button should copy the code block contents");
const desktopCodeLayout = await page.locator("shiki-code").first().evaluate((host) => {
  const elements = [];
  const visit = (root) => {
    for (const element of root.querySelectorAll("*")) {
      elements.push(element);
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  };
  if (host.shadowRoot) visit(host.shadowRoot);
  const pre = elements.find((element) => element.tagName === "PRE");
  const code = elements.find((element) => element.tagName === "CODE");
  const scrollers = elements.filter((element) => element.scrollWidth > element.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(element).overflowX));
  const scroller = scrollers.sort((a, b) => (b.scrollWidth - b.clientWidth) - (a.scrollWidth - a.clientWidth))[0] ?? pre;
  const language = elements.filter((element) => element.children.length === 0 && element.textContent.trim().toLowerCase() === "plaintext").sort((a, b) => a.getBoundingClientRect().width - b.getBoundingClientRect().width)[0];
  const languageRect = language?.getBoundingClientRect() ?? null;
  // Measure individual character boxes on the first rendered code line. A single
  // Range over the entire CODE node returns one union rectangle, which can span
  // thousands of pixels and falsely report collisions with the language badge.
  const characterRects = [];
  if (code) {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      for (let offset = 0; offset < node.textContent.length; offset += 1) {
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) characterRects.push(rect);
      }
    }
  }
  const firstLineTop = characterRects.length ? Math.min(...characterRects.map((rect) => rect.top)) : null;
  const firstLineRects = characterRects.filter((rect) => firstLineTop !== null && Math.abs(rect.top - firstLineTop) < 1);
  const overlapRects = languageRect ? firstLineRects.filter((rect) =>
    languageRect.left < rect.right && languageRect.right > rect.left
    && languageRect.top < rect.bottom && languageRect.bottom > rect.top
  ) : [];
  const textBounds = firstLineRects.length ? {
    left: Math.min(...firstLineRects.map((rect) => rect.left)),
    right: Math.max(...firstLineRects.map((rect) => rect.right)),
    top: firstLineTop,
    bottom: Math.max(...firstLineRects.map((rect) => rect.bottom)),
  } : null;
  return {
    hostWidth: host.getBoundingClientRect().width,
    pre: pre ? { clientWidth: pre.clientWidth, scrollWidth: pre.scrollWidth, overflowX: getComputedStyle(pre).overflowX, paddingTop: getComputedStyle(pre).paddingTop } : null,
    scroller: scroller ? { tag: scroller.tagName, clientWidth: scroller.clientWidth, scrollWidth: scroller.scrollWidth, overflowX: getComputedStyle(scroller).overflowX } : null,
    language: languageRect ? { text: language.textContent.trim(), left: languageRect.left, right: languageRect.right, top: languageRect.top, bottom: languageRect.bottom } : null,
    firstLineTextBounds: textBounds,
    firstLineCharacterCount: firstLineRects.length,
    overlappingCharacterRects: overlapRects.map((rect) => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom })),
    languageOverlapsCode: overlapRects.length > 0,
  };
});
assert.ok(desktopCodeLayout.scroller && desktopCodeLayout.scroller.scrollWidth > desktopCodeLayout.scroller.clientWidth + 1, "Desktop Shiki code line should overflow its code scroller: " + JSON.stringify(desktopCodeLayout));
assert.equal(desktopCodeLayout.languageOverlapsCode, false, "Shiki language label overlaps the code text: " + JSON.stringify(desktopCodeLayout));
const desktopDonate = page.locator(".joe_detail__operate .joe_donate .joe-font");
await desktopDonate.waitFor({ state: "visible", timeout: 10_000 });
assert.equal(await desktopDonate.getAttribute("aria-expanded"), "false", "Donation popover should start collapsed");
await desktopDonate.focus();
await page.keyboard.press("Enter");
await page.waitForFunction(() => document.querySelector(".joe_detail__operate .joe_donate")?.classList.contains("is-open") === true);
assert.equal(await desktopDonate.getAttribute("aria-expanded"), "true");
const desktopDonateImages = await page.locator(".joe_detail__operate .joe_donate_list img").count();
assert.equal(desktopDonateImages, 2, "Donation popover should render both configured QR codes");
await page.keyboard.press("Escape");
await page.waitForFunction(() => document.querySelector(".joe_detail__operate .joe_donate")?.classList.contains("is-open") !== true);
assert.equal(await desktopDonate.getAttribute("aria-expanded"), "false");

const desktopArticleMedia = await page.locator(".joe_detail__article").evaluate((article) => {
  const read = (selector) => {
    const element = article.querySelector(selector);
    const style = getComputedStyle(element);
    return { width: element.getBoundingClientRect().width, minWidth: style.minWidth, maxWidth: style.maxWidth };
  };
  return { iframe: read('[data-joe-article-embed-fixture="iframe"]'), video: read('[data-joe-article-embed-fixture="video"]'), articleWidth: article.getBoundingClientRect().width };
});
assert.equal(desktopArticleMedia.iframe.minWidth, "700px", "Desktop article iframe should retain the 700px minimum width");
assert.equal(desktopArticleMedia.video.minWidth, "700px", "Desktop article video should retain the 700px minimum width");
await page.screenshot({ path: path.join(screenshotDir, "post-reading-desktop.png"), fullPage: true });
markStage("article reading UX, code, media, sharing, and mobile regression");
const progressBar = page.locator(".joe_progress_bar");
await progressBar.waitFor({ state: "attached", timeout: 10_000 });
console.log("Article progress indicator is attached; final browser cleanup starting.");
await browser.close();
clearInterval(heartbeat);
clearTimeout(watchdog);
console.log("RUNTIME_COMPLETE", JSON.stringify({ elapsedSeconds: Math.round((Date.now() - runtimeStartedAt) / 1000) }));
