import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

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

// Exercise the actual Halo 2.28.1 console form (not only its JSON-config API).
// The page is opened in a fresh authenticated browser context; after each submit,
// the persisted server config and a newly loaded public page are checked.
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
  const modeField = settingsPage.locator('#color_mode, select[name="color_mode"], [name="color_mode"]');
  try {
    await modeField.first().waitFor({ state: "visible", timeout: 20_000 });
  } catch (error) {
    const diagnostic = await settingsPage.evaluate(() => ({
      url: location.href,
      title: document.title,
      bodyText: document.body?.innerText?.slice(0, 8000),
      forms: [...document.querySelectorAll("form")].map((form) => ({ id: form.id, name: form.getAttribute("name"), text: form.innerText.slice(0, 1000) })),
      fields: [...document.querySelectorAll("input,select,textarea,button")].slice(0, 100).map((el) => ({ tag: el.tagName, id: el.id, name: el.getAttribute("name"), type: el.getAttribute("type"), text: el.innerText?.slice(0, 120), value: el.value, aria: el.getAttribute("aria-label"), role: el.getAttribute("role"), html: el.outerHTML.slice(0, 1200) })),
      colorModeLabel: [...document.querySelectorAll("label,span,div,p")].find((el) => el.children.length < 3 && el.textContent?.trim() === "颜色模式")?.parentElement?.outerHTML?.slice(0, 5000),
    }));
    await mkdir("artifacts/halo-settings-admin", { recursive: true });
    await settingsPage.screenshot({ path: "artifacts/halo-settings-admin/admin-page-failure.png", fullPage: true }).catch(() => {});
    await writeFile("artifacts/halo-settings-admin/admin-page-diagnostic.json", JSON.stringify(diagnostic, null, 2));
    console.error("Halo admin settings page diagnostic:", JSON.stringify(diagnostic));
    throw error;
  }
  assert.equal(await modeField.count(), 1, "Halo admin appearance form did not expose a unique color_mode field");
  const saveButton = settingsPage.getByRole("button", { name: /保存|save/i }).last();
  assert.equal(await saveButton.count(), 1, "Halo admin theme settings save button was not found");

  const saveThroughAdmin = async (mode, hours) => {
    await modeField.selectOption(mode);
    if (mode === "auto") {
      await settingsPage.locator("#light_hours").fill(hours);
    }
    await saveButton.click();
    await settingsPage.getByText(/保存成功|保存成功|saved successfully/i).waitFor({ state: "visible", timeout: 10_000 }).catch(async () => {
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
  await settingsContext.close();
} finally {
  await settingsBrowser.close();
}

// Restore the original config after the real admin-form test so subsequent runtime
// fixtures start from the same deterministic baseline.
await adminRequest(themeBase + "/json-config", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(configBeforeSave),
});
const adminRestoredThemeConfig = await adminRequest(themeBase + "/json-config");
assert.deepEqual(adminRestoredThemeConfig.data, configBeforeSave, "Theme config was not restored after admin UI regression");
console.log("Restored original theme config after admin UI regression");

if (process.env.SETTINGS_ONLY === "true") {
  console.log("Settings-only runtime completed; skipping frontend/plugin regression by request.");
  process.exit(0);
}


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
const progressBar = page.locator(".joe_progress_bar");
await progressBar.waitFor({ state: "attached", timeout: 10_000 });
await page.evaluate(() => { document.documentElement.scrollTop = document.documentElement.scrollHeight; });
await page.waitForFunction(() => Number.parseFloat(document.querySelector(".joe_progress_bar")?.style.width ?? "0") > 95, null, { timeout: 5_000 });
const bottomProgressWidth = await progressBar.evaluate((element) => Number.parseFloat(element.style.width));
await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  document.dispatchEvent(new Event("scroll"));
});
await page.waitForFunction(() => Number.parseFloat(document.querySelector(".joe_progress_bar")?.style.width ?? "0") < 2, null, { timeout: 5_000 });
const heroTitle = page.locator(".joe_detail__title");
const originalHeroTitle = await heroTitle.innerText();
await heroTitle.evaluate((element) => { element.textContent = "Joe Neo 文章页超长标题响应式测试 ".repeat(8); });
const longTitleLayout = await heroTitle.evaluate((element) => ({ width: element.clientWidth, scrollWidth: element.scrollWidth, height: element.getBoundingClientRect().height }));
assert.ok(longTitleLayout.scrollWidth <= longTitleLayout.width + 1, "Long article title exceeds its hero container: " + JSON.stringify(longTitleLayout));
await page.screenshot({ path: path.join(screenshotDir, "post-reading-long-title.png"), fullPage: true });
await heroTitle.evaluate((element, title) => { element.textContent = title; }, originalHeroTitle);
const originalArticleMode = await page.locator("html").getAttribute("data-mode");
const lightDiagramSurface = await page.locator("[data-joe-article-diagram-fixture]").evaluate((element) => getComputedStyle(element).backgroundColor);
const visibleCodeBlock = page.locator(".joe_detail__article shiki-code-simple-variant pre").first();
await visibleCodeBlock.waitFor({ state: "visible", timeout: 10_000 });
const lightCodeSurface = await visibleCodeBlock.evaluate((element) => getComputedStyle(element).backgroundColor);
await page.evaluate(() => document.documentElement.setAttribute("data-mode", "dark"));
await page.waitForFunction(() => {
  const host = document.querySelector("shiki-code");
  const variant = host?.shadowRoot?.querySelector("shiki-code-simple-variant");
  return document.documentElement.getAttribute("data-color-scheme") === "dark" && variant?.getAttribute("color-scheme") === "dark";
}, null, { timeout: 10_000 });
const darkDiagramSurface = await page.locator("[data-joe-article-diagram-fixture]").evaluate((element) => getComputedStyle(element).backgroundColor);
const darkCodeSurface = await page.locator(".joe_detail__article shiki-code-simple-variant pre").first().evaluate((element) => getComputedStyle(element).backgroundColor);
const shikiVariantMode = await page.locator("shiki-code").first().evaluate((element) => {
  const variant = element.shadowRoot?.querySelector("shiki-code-simple-variant");
  return variant ? { colorScheme: variant.getAttribute("color-scheme"), style: variant.getAttribute("style"), background: getComputedStyle(variant).backgroundColor } : null;
});
const darkCodeHost = await page.locator("shiki-code").first().evaluate((element) => ({
  background: getComputedStyle(element).backgroundColor,
  shadowMarkup: element.shadowRoot?.innerHTML.slice(0, 2400) ?? null,
}));
const darkCodeAncestors = await page.locator(".joe_detail__article pre").first().evaluate((element) => {
  const ancestors = [];
  let node = element;
  while (node && ancestors.length < 5) {
    const style = getComputedStyle(node);
    ancestors.push({ tag: node.tagName, className: typeof node.className === "string" ? node.className : "", background: style.backgroundColor, color: style.color });
    node = node.parentElement;
  }
  return ancestors;
});
assert.notEqual(darkDiagramSurface, lightDiagramSurface, "Mermaid diagram surface should adapt to dark mode");
assert.equal(darkDiagramSurface, "rgb(48, 48, 48)", "Dark article diagram should use the dark theme surface");
assert.notEqual(darkCodeSurface, lightCodeSurface, "Visible Shiki code block should switch to its dark theme");
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(screenshotDir, "post-reading-dark.png"), fullPage: true });
await page.evaluate((mode) => mode ? document.documentElement.setAttribute("data-mode", mode) : document.documentElement.removeAttribute("data-mode"), originalArticleMode);
await page.setViewportSize({ width: 390, height: 844 });
await page.locator("shiki-code").first().evaluate((host) => {
  const scrollers = [];
  const visit = (root) => {
    for (const element of root.querySelectorAll("*")) {
      if (element.scrollWidth > element.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(element).overflowX)) scrollers.push(element);
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  };
  if (host.shadowRoot) visit(host.shadowRoot);
  const scroller = scrollers.sort((a, b) => (b.scrollWidth - b.clientWidth) - (a.scrollWidth - a.clientWidth))[0];
  if (scroller) scroller.scrollLeft = scroller.scrollWidth;
});
const mobileCodeLayout = await page.locator("shiki-code").first().evaluate((host) => {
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
    scroller: scroller ? { tag: scroller.tagName, clientWidth: scroller.clientWidth, scrollWidth: scroller.scrollWidth, overflowX: getComputedStyle(scroller).overflowX, scrollLeft: scroller.scrollLeft, maxScrollLeft: scroller.scrollWidth - scroller.clientWidth } : null,
    language: languageRect ? { text: language.textContent.trim(), left: languageRect.left, right: languageRect.right, top: languageRect.top, bottom: languageRect.bottom } : null,
    firstLineTextBounds: textBounds,
    firstLineCharacterCount: firstLineRects.length,
    overlappingCharacterRects: overlapRects.map((rect) => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom })),
    languageOverlapsCode: overlapRects.length > 0,
  };
});
assert.ok(mobileCodeLayout.scroller && mobileCodeLayout.scroller.scrollWidth > mobileCodeLayout.scroller.clientWidth + 1, "Mobile Shiki code line should be horizontally scrollable: " + JSON.stringify(mobileCodeLayout));
assert.ok(mobileCodeLayout.scroller.maxScrollLeft > 0 && mobileCodeLayout.scroller.scrollLeft > 0, "Mobile Shiki code line did not scroll to its end: " + JSON.stringify(mobileCodeLayout));
assert.equal(mobileCodeLayout.languageOverlapsCode, false, "Mobile Shiki language label overlaps the code text: " + JSON.stringify(mobileCodeLayout));
await page.screenshot({ path: path.join(screenshotDir, "post-reading-code-mobile-right.png"), fullPage: true });
await page.locator("shiki-code").first().evaluate((host) => {
  const visit = (root) => { for (const element of root.querySelectorAll("*")) { if (element.scrollWidth > element.clientWidth) element.scrollLeft = 0; if (element.shadowRoot) visit(element.shadowRoot); } };
  if (host.shadowRoot) visit(host.shadowRoot);
});
const mobileArticleMedia = await page.locator(".joe_detail__article").evaluate((article) => {
  const read = (selector) => {
    const element = article.querySelector(selector);
    const style = getComputedStyle(element);
    return { width: element.getBoundingClientRect().width, minWidth: style.minWidth, maxWidth: style.maxWidth };
  };
  return { iframe: read('[data-joe-article-embed-fixture="iframe"]'), video: read('[data-joe-article-embed-fixture="video"]'), articleWidth: article.getBoundingClientRect().width, articleScrollWidth: article.scrollWidth, articleClientWidth: article.clientWidth };
});
assert.equal(mobileArticleMedia.iframe.minWidth, "0px", "Mobile article iframe must release its desktop minimum width");
assert.equal(mobileArticleMedia.video.minWidth, "0px", "Mobile article video must release its desktop minimum width");
assert.ok(mobileArticleMedia.iframe.width <= mobileArticleMedia.articleWidth + 1, "Mobile iframe exceeds the article width: " + JSON.stringify(mobileArticleMedia));
assert.ok(mobileArticleMedia.video.width <= mobileArticleMedia.articleWidth + 1, "Mobile video exceeds the article width: " + JSON.stringify(mobileArticleMedia));
assert.ok(mobileArticleMedia.articleScrollWidth <= mobileArticleMedia.articleClientWidth + 1, "Embedded media causes article horizontal overflow: " + JSON.stringify(mobileArticleMedia));
const mediaVerticalLayout = await page.locator(".joe_detail__article").evaluate((article) => {
  const selectors = [
    '[data-joe-media-lead="true"]',
    '[data-joe-article-embed-fixture="iframe"]',
    '[data-joe-media-between="true"]',
    '[data-joe-article-embed-fixture="video"]',
    '[data-joe-media-before-diagram="true"]',
    '[data-joe-article-diagram-fixture="true"]',
  ];
  const entries = selectors.map((selector) => {
    const element = article.querySelector(selector);
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return { selector, top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height), marginTop: style.marginTop, marginBottom: style.marginBottom, minHeight: style.minHeight };
  });
  return { entries, iframeMinHeight: getComputedStyle(article.querySelector('[data-joe-article-embed-fixture="iframe"]')).minHeight, articleHeight: Math.round(article.getBoundingClientRect().height) };
});
const mobileTableLayout = await page.locator(".joe_detail__article table").evaluate((table) => ({ scrollWidth: table.scrollWidth, clientWidth: table.clientWidth, overflowX: getComputedStyle(table).overflowX }));
assert.equal(mobileTableLayout.overflowX, "auto", "Article table should expose horizontal scrolling on mobile");
assert.ok(mobileTableLayout.scrollWidth > mobileTableLayout.clientWidth, "Wide article table fixture should require horizontal scrolling");
const mobileDocumentWidth = await page.locator("html").evaluate((element) => element.scrollWidth);
assert.ok(mobileDocumentWidth <= 390, "Scrollable article table expands the mobile page: " + mobileDocumentWidth);
await page.screenshot({ path: path.join(screenshotDir, "post-reading-mobile.png"), fullPage: true });
await page.goto(baseUrl + postPath, { waitUntil: "domcontentloaded", timeout: 45_000 });
await page.locator("#js-toc-mobile .toc-link").first().waitFor({ state: "attached", timeout: 10_000 });
const mobileTocButton = page.locator(".joe_action .toc");
// The collision guard may correctly hide the dock at the initial scroll position.
// Move through the article until a clear region is reached before testing TOC interaction.
for (let attempt = 0; attempt < 8; attempt += 1) {
  if (await mobileTocButton.isVisible()) break;
  await page.evaluate(() => window.scrollBy(0, Math.max(120, Math.round(window.innerHeight * 0.55))));
  await page.waitForTimeout(100);
}
await mobileTocButton.waitFor({ state: "visible", timeout: 5_000 });
assert.equal(await mobileTocButton.getAttribute("aria-expanded"), "false");
await mobileTocButton.click();
const mobileTocDrawer = page.locator("#joe-mobile-toc-drawer.active");
await mobileTocDrawer.waitFor({ state: "visible", timeout: 5_000 });
await page.locator("#js-toc-mobile .toc-link").first().waitFor({ state: "visible", timeout: 5_000 });
assert.equal(await mobileTocButton.getAttribute("aria-expanded"), "true");
await page.keyboard.press("Escape");
await mobileTocDrawer.waitFor({ state: "hidden", timeout: 5_000 });
assert.equal(await mobileTocButton.getAttribute("aria-expanded"), "false");
// Drawer and backdrop have independent visibility transitions. Wait for the
// backdrop to stop intercepting pointer events before exercising a second open.
const mobileTocBackdrop = page.locator(".joe_header__mask");
await mobileTocBackdrop.waitFor({ state: "hidden", timeout: 5_000 });
assert.equal(await mobileTocBackdrop.evaluate((mask) => mask.classList.contains("active")), false, "Mobile TOC backdrop should be inactive after Escape");
const mobileTocLinks = await page.locator("#js-toc-mobile .toc-link").count();
// Closing the drawer can restore the previous scroll position while the
// reading dock independently recalculates its collision-safe visibility.
// Re-enter a clear article region before testing the second open.
for (let attempt = 0; attempt < 8; attempt += 1) {
  if (await mobileTocButton.isVisible()) break;
  await page.evaluate(() => window.scrollBy(0, Math.max(120, Math.round(window.innerHeight * 0.55))));
  await page.waitForTimeout(100);
}
await mobileTocButton.waitFor({ state: "visible", timeout: 5_000 });
await mobileTocButton.click();
await mobileTocDrawer.waitFor({ state: "visible", timeout: 5_000 });
const firstTocHref = await page.locator("#js-toc-mobile .toc-link").first().getAttribute("href");
assert.ok(firstTocHref?.startsWith("#"), "Mobile TOC entries should link to article headings");
await page.locator("#js-toc-mobile .toc-link").first().click();
await mobileTocDrawer.waitFor({ state: "hidden", timeout: 5_000 });
assert.equal(await page.locator("html").evaluate((element) => element.ownerDocument.defaultView.location.hash), firstTocHref, "Selecting a TOC entry should navigate to its heading");
// Position the dock over the copyright text at the end of the reading wrapper.
// This catches the prior gap: the dock check used to stop at .joe_detail__article.
await page.evaluate(() => {
  const copyright = document.querySelector(".joe_detail__copyright");
  const dock = document.querySelector(".joe_action");
  if (copyright && dock) {
    const dockHeight = dock.getBoundingClientRect().height || 180;
    const targetViewportY = window.innerHeight - dockHeight / 2 - 35;
    window.scrollTo(0, window.scrollY + copyright.getBoundingClientRect().top - targetViewportY);
  }
});
await page.waitForTimeout(250);
const mobileActionOverlap = await page.locator(".joe_action").evaluate((dock) => {
  const dockRect = dock.getBoundingClientRect();
  const walker = document.createTreeWalker(document.querySelector(".joe_detail-wrapper"), NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  let overlap = false;
  let node;
  while ((node = walker.nextNode())) {
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width > 0 && rect.height > 0 && rect.left < dockRect.right && rect.right > dockRect.left && rect.top < dockRect.bottom && rect.bottom > dockRect.top) {
        overlap = true;
        break;
      }
    }
    if (overlap) break;
  }
  if (!overlap) {
    for (const block of document.querySelectorAll(".joe_detail-wrapper img, .joe_detail-wrapper iframe, .joe_detail-wrapper video, .joe_detail-wrapper pre, .joe_detail-wrapper table, .joe_detail-wrapper .mermaid, .joe_detail-wrapper svg")) {
      const rect = block.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.left < dockRect.right && rect.right > dockRect.left && rect.top < dockRect.bottom && rect.bottom > dockRect.top) {
        overlap = true;
        break;
      }
    }
  }
  const style = getComputedStyle(dock);
  const copyright = document.querySelector(".joe_detail__copyright");
  const copyrightRect = copyright?.getBoundingClientRect();
  return { overlap, hidden: style.visibility === "hidden" || Number.parseFloat(style.opacity) <= 0.02, className: dock.className, copyrightTop: copyrightRect?.top ?? null, dockTop: dockRect.top, dockBottom: dockRect.bottom };
});
assert.ok(!mobileActionOverlap.overlap || mobileActionOverlap.hidden, "Mobile action dock overlaps visible article text: " + JSON.stringify(mobileActionOverlap));
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(200);
const mobileActionDockLayout = await page.locator(".joe_action").evaluate((element) => {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return { left: rect.left, right: rect.right, bottom: window.innerHeight - rect.bottom, background: style.backgroundColor, viewportWidth: window.innerWidth };
});
assert.ok(mobileActionDockLayout.left >= 0 && mobileActionDockLayout.right <= mobileActionDockLayout.viewportWidth, "Mobile action dock should stay inside the viewport: " + JSON.stringify(mobileActionDockLayout));
assert.notEqual(mobileActionDockLayout.background, "rgba(0, 0, 0, 0)", "Mobile action dock should have an opaque surface so it does not visually blend into article text");
const longCopyrightLayout = await page.locator(".joe_detail__copyright .item .link").first().evaluate((link) => {
  link.textContent = "https://example.test/" + "very-long-copyright-permalink-segment-".repeat(8);
  const parent = link.parentElement;
  return { documentWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth, linkWidth: link.getBoundingClientRect().width, parentWidth: parent.getBoundingClientRect().width };
});
assert.ok(longCopyrightLayout.documentWidth <= longCopyrightLayout.viewportWidth + 1, "Long copyright URL expands the mobile document: " + JSON.stringify(longCopyrightLayout));
assert.ok(longCopyrightLayout.linkWidth <= longCopyrightLayout.parentWidth + 1, "Long copyright URL exceeds its text container: " + JSON.stringify(longCopyrightLayout));
const mobileDonate = page.locator(".joe_detail__operate .joe_donate .joe-font");
await mobileDonate.focus();
await page.keyboard.press("Enter");
await page.waitForFunction(() => document.querySelector(".joe_detail__operate .joe_donate")?.classList.contains("is-open") === true);
const mobileDonateLayout = await page.locator(".joe_detail__operate .joe_donate_list").evaluate((element) => ({ left: element.getBoundingClientRect().left, right: element.getBoundingClientRect().right, width: element.getBoundingClientRect().width, viewportWidth: window.innerWidth }));
assert.ok(mobileDonateLayout.left >= 0 && mobileDonateLayout.right <= mobileDonateLayout.viewportWidth, "Mobile donation popover exceeds viewport: " + JSON.stringify(mobileDonateLayout));
await page.keyboard.press("Escape");
await page.waitForFunction(() => document.querySelector(".joe_detail__operate .joe_donate")?.classList.contains("is-open") !== true);
await page.setViewportSize({ width: 1440, height: 1000 });
const articleShell = await page.evaluate(() => {
  const style = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const css = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return { present: true, width: Math.round(rect.width), height: Math.round(rect.height), fontSize: css.fontSize, fontWeight: css.fontWeight, marginBottom: css.marginBottom, padding: css.padding, lineHeight: css.lineHeight, display: css.display };
  };
  return {
    title: style(".joe_detail__title"),
    author: style(".joe_detail__count .author"),
    avatar: style(".joe_detail__count .avatar"),
    article: style(".joe_detail__article"),
    toc: style(".toc-container"),
    operate: style(".joe_detail__operate"),
    copyright: style(".joe_detail__copyright"),
    navigation: { count: document.querySelectorAll(".joe_post__pagination-item").length, empty: document.querySelectorAll(".joe_post__pagination-item.is-empty").length },
    related: { visible: !!document.querySelector(".joe_related") && getComputedStyle(document.querySelector(".joe_related")).display !== "none", cards: document.querySelectorAll(".joe_related__list > li").length },
    overflow: { document: document.documentElement.scrollWidth, viewport: window.innerWidth },
  };
});
assert.equal(articleShell.title?.fontSize, "28px", "Classic article title font size should match the Joe6 baseline");
assert.equal(articleShell.title?.marginBottom, "30px", "Classic article title bottom spacing should match Joe6");
assert.ok(articleShell.author?.present, "Article author metadata should be visible");
assert.ok(articleShell.article?.padding.startsWith("15px"), "Article body should retain Joe6 top padding");
assert.ok(articleShell.operate?.present, "Article operation bar should render");
assert.ok(articleShell.copyright?.present, "Article copyright block should render");
assert.equal(articleShell.navigation.count, 2, "Article should render both navigation positions");
assert.ok(articleShell.related.visible && articleShell.related.cards > 0, "Related article cards should render when candidates exist");
assert.ok(articleShell.overflow.document <= articleShell.overflow.viewport + 1, "Desktop article page should not overflow horizontally");
await page.screenshot({ path: path.join(screenshotDir, "article-reading-desktop.png"), fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: path.join(screenshotDir, "article-reading-mobile.png"), fullPage: true });
const mobileArticleShell = await page.evaluate(() => ({
  viewport: window.innerWidth,
  document: document.documentElement.scrollWidth,
  navigationColumns: getComputedStyle(document.querySelector(".joe_post__pagination")).gridTemplateColumns,
  relatedCards: document.querySelectorAll(".joe_related__list > li").length,
  tocDisplay: document.querySelector(".toc-container") ? getComputedStyle(document.querySelector(".toc-container")).display : "missing",
}));
assert.ok(mobileArticleShell.document <= mobileArticleShell.viewport + 1, "Mobile article page should not overflow horizontally");
assert.equal(mobileArticleShell.tocDisplay, "none", "Desktop table of contents should be hidden on mobile");
await page.setViewportSize({ width: 1440, height: 1000 });
const articleLayout = { copyrightCopy, shareCopy, codeCopy, desktopCodeLayout, mobileCodeLayout, desktopDonateImages, mobileDonateLayout, desktop: desktopArticleMedia, mobile: mobileArticleMedia, mediaVerticalLayout, longTitleLayout, mobileTableLayout, mobileDocumentWidth, mobileActionOverlap, bottomProgressWidth, lightDiagramSurface, darkDiagramSurface, lightCodeSurface, darkCodeSurface, darkCodeAncestors, darkCodeHost, shikiVariantMode, mobileTocLinks, mobileTocKeyboard: true, articleShell, mobileArticleShell };
console.log("Article media regression passed:", JSON.stringify(articleLayout));

await page.goto(baseUrl + sparsePostPath, { waitUntil: "domcontentloaded", timeout: 45_000 });
await page.locator(".joe_detail__title").waitFor({ state: "visible", timeout: 10_000 });
const sparseArticle = await page.evaluate(() => ({
  title: document.querySelector(".joe_detail__title")?.textContent?.trim() ?? "",
  categoryCount: document.querySelectorAll(".joe_detail__category .item").length,
  heroCount: document.querySelectorAll(".joe_post_hero").length,
  navigationCount: document.querySelectorAll(".joe_post__pagination-item").length,
  emptyNavigationCount: document.querySelectorAll(".joe_post__pagination-item.is-empty").length,
  navigationCoverCount: document.querySelectorAll(".joe_post__pagination-item .cover").length,
  navigationFallbackCount: document.querySelectorAll('.joe_post__pagination-item img[data-fallback="thumbnail"]').length,
}));
assert.equal(sparseArticle.title, "Joe Neo Sparse Article Fixture");
assert.equal(sparseArticle.categoryCount, 0, "An article without categories must not render an empty category row");
assert.equal(sparseArticle.heroCount, 0, "Classic header must not render an immersive hero without a cover");
assert.equal(sparseArticle.navigationCount, 2, "Both article navigation positions must remain represented");
assert.ok(sparseArticle.emptyNavigationCount >= 1, "Missing previous/next articles must render an empty-state card");
assert.equal(sparseArticle.navigationCoverCount, 1, "An adjacent article without its own cover should use the configured default thumbnail");
assert.equal(sparseArticle.navigationFallbackCount, 1, "Default thumbnail navigation media must retain image-fallback handling");
console.log("Sparse article boundary regression passed:", JSON.stringify(sparseArticle));

let interactionReport = null;
if (enableInteractionFixtures) {
  await page.goto(baseUrl + postPath, { waitUntil: "domcontentloaded", timeout: 45_000 });

  // Search Widget: open through Joe Next's actual navigation button, then search the fixture post.
  const searchButtons = page.locator('button[data-joe-search]');
  await searchButtons.first().waitFor({ state: "visible", timeout: 30_000 });
  await searchButtons.first().click();
  const searchModal = page.locator("search-modal");
  await searchModal.waitFor({ state: "attached", timeout: 30_000 });
  await page.waitForFunction(() => {
    const modal = document.querySelector("search-modal");
    return Boolean(modal && modal.open && modal.shadowRoot?.querySelector("search-form"));
  }, null, { timeout: 15_000 });
  const searchInput = page.locator("search-modal").locator("search-form").locator("input");
  await searchInput.fill("Joe Neo Halo 2.28.1 Smoke Post");
  const searchHit = page.locator("search-modal").locator("search-form").locator("li").filter({ hasText: "Joe Neo Halo 2.28.1 Smoke Post" }).first();
  await searchHit.waitFor({ state: "visible", timeout: 30_000 });
  const searchTitle = await searchHit.locator("h2").innerText();
  assert.ok(searchTitle.includes("Joe Neo Halo 2.28.1 Smoke Post"), "Search Widget did not return the published fixture post");
  await page.keyboard.press("Escape");
  interactionReport = { search: { opened: true, fixtureResultFound: true, title: searchTitle } };
  console.log("Search Widget opened and returned the published fixture post");

  // Bookmark: verify the theme button toggles the current-site local storage record in both directions.
  const bookmarkButton = page.locator("[data-joe-bookmark]:visible").first();
  await bookmarkButton.waitFor({ state: "visible", timeout: 15_000 });
  await bookmarkButton.click();
  assert.equal(await bookmarkButton.getAttribute("aria-pressed"), "true", "Bookmark button did not enter the saved state");
  const savedBookmark = await page.evaluate(() => JSON.parse(localStorage.getItem("joe-neo:bookmarks") || "[]"));
  assert.ok(savedBookmark.some((item) => item.id === "joe-neo-smoke-post"), "Bookmark was not persisted to the theme's bookmark store");
  await bookmarkButton.click();
  assert.equal(await bookmarkButton.getAttribute("aria-pressed"), "false", "Bookmark button did not clear the saved state");
  const clearedBookmarks = await page.evaluate(() => JSON.parse(localStorage.getItem("joe-neo:bookmarks") || "[]"));
  assert.ok(!clearedBookmarks.some((item) => item.id === "joe-neo-smoke-post"), "Bookmark removal did not clear the theme's bookmark store");

  // Upvote: exercise the theme button and Halo's public tracker endpoint.
  const likeButton = page.locator("[data-joe-like]:visible").first();
  await likeButton.waitFor({ state: "visible", timeout: 15_000 });
  const upvoteResponsePromise = page.waitForResponse((response) =>
    response.url().includes("/apis/api.halo.run/v1alpha1/trackers/upvote")
    && response.request().method() === "POST",
    { timeout: 30_000 },
  );
  await likeButton.click();
  const upvoteResponse = await upvoteResponsePromise;
  assert.ok([200, 201, 204].includes(upvoteResponse.status()), "Halo upvote tracker failed with HTTP " + upvoteResponse.status());
  await page.waitForFunction(() => [...document.querySelectorAll("[data-joe-like]")].some((button) => button.getAttribute("aria-pressed") === "true"), null, { timeout: 10_000 });
  await page.waitForTimeout(750);
  assert.equal(upvoteNetwork.requests.length, 1, "One click should send exactly one Halo upvote request: " + JSON.stringify(upvoteNetwork));
  assert.equal(upvoteNetwork.responses.length, 1, "One click should receive exactly one Halo upvote response: " + JSON.stringify(upvoteNetwork));
  // Keep the separately emitted requestfailed event for diagnosis. It is not counted as a
  // second outgoing request unless the request event itself confirms that fact.
  interactionReport.upvoteNetwork = upvoteNetwork;
  interactionReport.bookmark = { savedAndRemoved: true, storageKey: "joe-neo:bookmarks" };
  interactionReport.upvote = { requestAccepted: true, status: upvoteResponse.status(), target: "posts/joe-neo-smoke-post" };
  console.log("Bookmark toggle and Halo upvote interaction passed");

  // Comment Widget: Halo replaces <halo-comment> with an extension-point host and the plugin mounts its widget there.
  const commentHost = page.locator("#comment-content-halo-run-Post-joe-neo-smoke-post");
  await commentHost.waitFor({ state: "attached", timeout: 30_000 });
  // The Comment Widget mounts lazily on intersection; bring the host into the viewport first.
  await commentHost.scrollIntoViewIfNeeded();
  const commentWidget = commentHost.locator("comment-widget");
  await commentWidget.waitFor({ state: "attached", timeout: 30_000 });
  const contentEditor = page.locator("comment-widget").locator("comment-form").locator("base-form").locator("comment-editor").locator('[contenteditable="true"]');
  await contentEditor.waitFor({ state: "visible", timeout: 30_000 });
  const displayName = page.locator("comment-widget").locator("comment-form").locator("base-form").locator('input[name="displayName"]');
  const email = page.locator("comment-widget").locator("comment-form").locator("base-form").locator('input[name="email"]');
  await displayName.waitFor({ state: "visible", timeout: 15_000 });
  await displayName.fill("Joe Neo CI Commenter");
  await email.fill("joe-neo-ci@example.test");
  const commentText = "Joe Neo CI Comment Fixture";
  await contentEditor.fill(commentText);
  const commentSubmit = page.locator("comment-widget").locator("comment-form").locator("base-form").locator("button.form-submit");
  const commentResponsePromise = page.waitForResponse((response) =>
    response.url().includes("/apis/api.halo.run/v1alpha1/comments")
    && response.request().method() === "POST",
    { timeout: 30_000 },
  );
  await commentSubmit.click();
  const commentResponse = await commentResponsePromise;
  assert.ok([200, 201].includes(commentResponse.status()), "Comment submission API failed with HTTP " + commentResponse.status());
  const commentPayload = await commentResponse.json();
  assert.ok(JSON.stringify(commentPayload).includes(commentText), "Comment API response did not contain the submitted fixture comment");
  interactionReport.comment = { submitted: true, status: commentResponse.status(), text: commentText };
  console.log("Comment Widget submitted anonymous fixture comment");
}

// Exercise homepage responsive breakpoints, long titles, empty lists and failed-image fallback.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const homeFixture = await page.evaluate(() => {
  const root = document.createElement("section");
  root.dataset.joeHomeRegressionFixture = "true";
  root.innerHTML = `
    <div class="joe_index__banner"><div class="swiper"><div class="item"></div></div></div>
    <ul class="joe_index__hot-list">
      <li class="item"><figure class="inner"><img class="image" alt="推荐一"><figcaption class="title">推荐一</figcaption></figure></li>
      <li class="item"><figure class="inner"><img class="image" alt="推荐二"><figcaption class="title">推荐二</figcaption></figure></li>
      <li class="item"><figure class="inner"><img class="image" alt="推荐三"><figcaption class="title">推荐三</figcaption></figure></li>
      <li class="item"><figure class="inner"><img class="image" alt="推荐四"><figcaption class="title">推荐四</figcaption></figure></li>
    </ul>
    <div class="joe_list" style="width:440px">
      <article class="joe_list__item default">
        <div class="thumbnail"></div>
        <div class="information"><h2 class="title">${"超长文章标题".repeat(18)}</h2><p class="abstract">用于检查窄容器下摘要是否按设计隐藏，以及标题是否限制为两行。</p></div>
      </article>
    </div>
    <ul class="joe_list" data-joe-empty-fixture="true"></ul>
    <img data-joe-fallback-fixture="true" data-fallback="thumbnail" alt="回退封面测试">
  `;
  document.body.append(root);
  const fallbackImage = root.querySelector("[data-joe-fallback-fixture]");
  fallbackImage.src = "data:image/png;base64,invalid";
  return true;
});
assert.equal(homeFixture, true, "Homepage regression fixture should mount");
const responsiveHeights = [];
for (const [width, expected] of [[1440, 400], [1180, 360], [1100, 350], [980, 340], [700, 300], [390, 220]]) {
  await page.setViewportSize({ width, height: 900 });
  const height = await page.locator("[data-joe-home-regression-fixture] .joe_index__banner .swiper").evaluate((el) => Math.round(el.getBoundingClientRect().height));
  assert.equal(height, expected, "Homepage carousel height mismatch at viewport " + width);
  responsiveHeights.push({ width, height });
}
await page.setViewportSize({ width: 1440, height: 900 });
const desktopFeaturedColumns = await page.locator("[data-joe-home-regression-fixture] .joe_index__hot-list").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
assert.equal(desktopFeaturedColumns, 4, "Desktop featured cards should use four columns");
await page.setViewportSize({ width: 700, height: 900 });
const mobileFeaturedColumns = await page.locator("[data-joe-home-regression-fixture] .joe_index__hot-list").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
assert.equal(mobileFeaturedColumns, 2, "Mobile featured cards should use two columns");
const longTitleStyle = await page.locator("[data-joe-home-regression-fixture] .joe_list__item .title").evaluate((el) => {
  const style = getComputedStyle(el);
  return { lineClamp: style.webkitLineClamp, overflow: style.overflow };
});
assert.equal(longTitleStyle.lineClamp, "2", "Long article titles should be clamped to two lines");
assert.equal(longTitleStyle.overflow, "hidden", "Long article titles should not overflow");
assert.equal(await page.locator("[data-joe-empty-fixture] > *").count(), 0, "An empty article list should remain a valid empty state");
await page.waitForFunction(() => {
  const image = document.querySelector("[data-joe-fallback-fixture]");
  return image?.dataset.fallbackApplied === "true" && image.getAttribute("src")?.includes("default_thumbnail");
}, null, { timeout: 5_000 });
await page.locator("[data-joe-home-regression-fixture]").evaluate((el) => el.remove());
console.log("Homepage regression passed:", JSON.stringify({ responsiveHeights, desktopFeaturedColumns, mobileFeaturedColumns, longTitleStyle, emptyList: true, imageFallback: true }));

// Capture deterministic desktop dropdown states using the production navigation structure.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const desktopNav = page.locator(".joe_header__above-nav");
await desktopNav.waitFor({ state: "visible", timeout: 15_000 });
await desktopNav.evaluate((nav) => {
  const dropdown = document.createElement("div");
  dropdown.className = "joe_dropdown active";
  dropdown.dataset.joeVisualFixture = "true";
  dropdown.innerHTML = '<div class="joe_dropdown__link"><a class="item" href="#">回归菜单</a><button class="joe_dropdown__toggle" type="button" aria-expanded="true" aria-label="回归菜单子菜单">⌄</button></div><ul class="joe_dropdown__menu"><li><a class="item" href="#">一级菜单项</a></li><li class="joe_nav_sub-li"><a class="item" href="#">二级菜单项　›</a><ol class="joe_nav_sub"><li><a class="item" href="#">三级菜单项</a></li></ol></li></ul>';
  nav.append(dropdown);
});
const dropdownFixture = page.locator("[data-joe-visual-fixture]");
await dropdownFixture.waitFor({ state: "visible", timeout: 5_000 });
await page.waitForFunction(() => {
  const menu = document.querySelector("[data-joe-visual-fixture] .joe_dropdown__menu");
  return Boolean(menu && getComputedStyle(menu).visibility === "visible" && Number.parseFloat(getComputedStyle(menu).opacity) > 0.98);
}, null, { timeout: 5_000 });
await page.screenshot({ path: path.join(screenshotDir, "header-dropdown.png"), fullPage: false });
await dropdownFixture.locator(".joe_nav_sub-li").hover();
await page.waitForFunction(() => {
  const menu = document.querySelector("[data-joe-visual-fixture] .joe_nav_sub");
  return Boolean(menu && getComputedStyle(menu).visibility === "visible" && Number.parseFloat(getComputedStyle(menu).opacity) > 0.98);
}, null, { timeout: 5_000 });
await page.screenshot({ path: path.join(screenshotDir, "header-nested-dropdown.png"), fullPage: false });

// Capture the desktop sidebar independently for Joe6 card rhythm and overflow review.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const desktopAside = page.locator(".joe_aside");
await desktopAside.waitFor({ state: "visible", timeout: 15_000 });
const asideLayout = await desktopAside.evaluate((element) => ({
  width: element.getBoundingClientRect().width,
  scrollWidth: element.scrollWidth,
  clientWidth: element.clientWidth,
  cards: element.querySelectorAll(".joe_aside__item").length,
  titledCards: element.querySelectorAll(".joe_aside__item-title").length,
}));
assert.ok(Math.abs(asideLayout.width - 280) <= 1, "Desktop sidebar should match Joe6 280px width: " + JSON.stringify(asideLayout));
assert.ok(asideLayout.cards > 0, "Desktop sidebar should render widget cards");
assert.ok(asideLayout.scrollWidth <= asideLayout.clientWidth + 1, "Desktop sidebar has horizontal overflow: " + JSON.stringify(asideLayout));
await desktopAside.screenshot({ path: path.join(screenshotDir, "aside-desktop.png") });

// Capture the complete desktop footer independently so its information density and wrapping
// can be reviewed without scaling the full-page home screenshot.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const desktopFooter = page.locator(".joe_footer");
const desktopFooterShow = page.locator(".joe_footer__show");
await desktopFooterShow.waitFor({ state: "visible", timeout: 15_000 });
assert.ok(await desktopFooterShow.locator(".joe_footer__life").isVisible(), "Desktop footer uptime block should be visible");
assert.ok(await desktopFooterShow.locator(".joe_footer__nav .groups").isVisible(), "Desktop footer link groups should be visible");
await desktopFooter.waitFor({ state: "visible", timeout: 15_000 });
await desktopFooter.scrollIntoViewIfNeeded();
await page.waitForFunction(() => {
  const actions = document.querySelector(".joe_action");
  return !actions || Number.parseFloat(getComputedStyle(actions).opacity) <= 0.02;
}, null, { timeout: 5000 });
const desktopFooterLayout = await desktopFooter.evaluate((element) => ({
  width: element.getBoundingClientRect().width,
  scrollWidth: element.scrollWidth,
  clientWidth: element.clientWidth,
  height: element.getBoundingClientRect().height,
}));
assert.ok(desktopFooterLayout.width <= 1441, "Desktop footer exceeds the viewport width: " + JSON.stringify(desktopFooterLayout));
assert.ok(desktopFooterLayout.scrollWidth <= desktopFooterLayout.clientWidth + 1, "Desktop footer has horizontal overflow: " + JSON.stringify(desktopFooterLayout));
await desktopFooter.screenshot({ path: path.join(screenshotDir, "footer-desktop.png") });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const mobileFooter = page.locator(".joe_footer");
const mobileFooterShow = page.locator(".joe_footer__show");
await mobileFooterShow.waitFor({ state: "visible", timeout: 15_000 });
assert.ok(await mobileFooterShow.locator(".joe_footer__life").isVisible(), "Mobile footer uptime block should be visible");
assert.ok(await mobileFooterShow.locator(".joe_footer__nav .groups").isVisible(), "Mobile footer link groups should be visible");
await mobileFooter.waitFor({ state: "visible", timeout: 15_000 });
await mobileFooter.scrollIntoViewIfNeeded();
await page.waitForFunction(() => {
  const actions = document.querySelector(".joe_action");
  return !actions || Number.parseFloat(getComputedStyle(actions).opacity) <= 0.02;
}, null, { timeout: 5000 });
const mobileFooterLayout = await mobileFooter.evaluate((element) => ({
  width: element.getBoundingClientRect().width,
  scrollWidth: element.scrollWidth,
  clientWidth: element.clientWidth,
  height: element.getBoundingClientRect().height,
}));
assert.ok(mobileFooterLayout.width <= 391, "Mobile footer exceeds the viewport width: " + JSON.stringify(mobileFooterLayout));
assert.ok(mobileFooterLayout.scrollWidth <= mobileFooterLayout.clientWidth + 1, "Mobile footer has horizontal overflow: " + JSON.stringify(mobileFooterLayout));
await mobileFooter.screenshot({ path: path.join(screenshotDir, "footer-mobile.png") });

// Restore the exact original theme configuration after the live front-end assertion.
await adminRequest(themeBase + "/json-config", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(configBeforeSave),
});
const restoredThemeConfig = await adminRequest(themeBase + "/json-config");
assert.deepEqual(restoredThemeConfig.data, configBeforeSave, "Original theme config was not restored after setting regression");

// Re-open the page before the drawer test to keep its initial state deterministic.
await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
const mobileMenuButton = page.locator(".joe_header__above-slideicon");
const mobileDrawer = page.locator("#joe-mobile-drawer");
await mobileMenuButton.waitFor({ state: "visible", timeout: 15_000 });
await mobileMenuButton.click();
await mobileDrawer.waitFor({ state: "visible", timeout: 10_000 });
assert.equal(await mobileMenuButton.getAttribute("aria-expanded"), "true");
// Visibility changes at the start of the slide transition; wait for the drawer to reach its final viewport position.
await page.waitForFunction(() => {
  const drawer = document.querySelector("#joe-mobile-drawer");
  if (!drawer || !drawer.classList.contains("active")) return false;
  const rect = drawer.getBoundingClientRect();
  const transform = getComputedStyle(drawer).transform;
  const translateX = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
  return Math.abs(rect.left) <= 1 && Math.abs(translateX) <= 1 && rect.width > 0;
}, { timeout: 10_000 });
const drawerBox = await mobileDrawer.boundingBox();
assert.ok(drawerBox, "Mobile drawer should have a measurable box after opening");
assert.ok(Math.abs(drawerBox.x) <= 1, `Mobile drawer should align to viewport left edge, got x=${drawerBox.x}`);
assert.ok(Math.abs(drawerBox.width - Math.min(390 * 0.78, 480)) <= 8, `Mobile drawer width should match Joe6 baseline, got ${drawerBox.width}`);
await page.screenshot({ path: path.join(screenshotDir, "mobile-drawer.png"), fullPage: false });
await page.keyboard.press("Escape");
await page.waitForFunction(() => document.querySelector(".joe_header__above-slideicon")?.getAttribute("aria-expanded") === "false");
await mobileDrawer.waitFor({ state: "hidden", timeout: 5_000 });
await page.screenshot({ path: path.join(screenshotDir, "home-mobile.png"), fullPage: true });
await browser.close();

assert.deepEqual(themeAssetFailures, [], "Theme static assets returned HTTP errors");
assert.deepEqual(pageErrors, [], "Browser JavaScript runtime errors were reported");

const report = {
  halo: "2.28.1",
  theme: installed.data?.metadata?.name,
  activated: active.data?.metadata?.name,
  themeSettingLoaded: Boolean(setting.data),
  testContent: { postPath, pagePath, customPages },
  articleBoundaryRegression: { ownerlessPostPath, ...ownerlessBoundary },
  pluginTemplateMode: expectPluginFragmentLayout ? "plugin-jar-fallback" : "joe-next-theme-overrides-plus-photo-detail-fallback",
  themeSettingChange: { key: "appearance.content_width", changedValue: changedContentWidth, restored: true },
  rssFixture: enableRssFixture ? { feedUrl: rssFeedUrl, refresh: rssRefreshReport, publicFeedAndFriendsPage: "asserted" } : null,
  interactionRegression: interactionReport,
  rendered,
  themeAssetFailures,
  sameOriginHttpFailures,
  failedRequests,
  pageErrors,
  consoleErrors,
  asideLayout,
  footerLayout: { desktop: desktopFooterLayout, mobile: mobileFooterLayout, expandedContentVisible: true },
  articleLayout,
  screenshots: screenshotDir,
};
await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
console.log("Halo 2.28.1 theme install and page-render smoke tests passed.");

// CI test harness revision.
