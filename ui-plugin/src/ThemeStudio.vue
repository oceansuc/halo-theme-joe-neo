<script setup lang="ts">
import { axiosInstance } from "@halo-dev/api-client";
import { computed, onMounted, reactive, ref } from "vue";

type ThemeConfig = Record<string, Record<string, unknown>>;
type ConfigResponse = { data: ThemeConfig };

const endpoint = "/apis/api.console.halo.run/v1alpha1/themes/theme-joe-neo/json-config";
const loading = ref(true);
const saving = ref(false);
const error = ref("");
const notice = ref("");
const configLoaded = ref(false);
const draft = reactive({
  color_mode: "user",
  light_hours: "5:00~19:00",
  content_width: 1320,
  accent_light: "#1A73E8",
  accent_dark: "#6D6969",
});
const previewStyle = computed(() => ({
  "--studio-light": draft.accent_light,
  "--studio-dark": draft.accent_dark,
}));

function readAppearance(config: ThemeConfig) {
  const appearance = config.appearance ?? {};
  draft.color_mode = String(appearance.color_mode ?? "user");
  draft.light_hours = String(appearance.light_hours ?? "5:00~19:00");
  draft.content_width = Number(appearance.content_width ?? 1320);
  draft.accent_light = String(appearance.accent_light ?? "#1A73E8");
  draft.accent_dark = String(appearance.accent_dark ?? "#6D6969");
}

async function loadConfig() {
  loading.value = true;
  error.value = "";
  notice.value = "";
  try {
    const response = await axiosInstance.get<ConfigResponse>(endpoint);
    readAppearance(response.data.data);
    configLoaded.value = true;
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : "读取主题配置失败";
  } finally {
    loading.value = false;
  }
}

function validateDraft() {
  if (!Number.isFinite(draft.content_width) || draft.content_width < 960 || draft.content_width > 1920) {
    error.value = "内容最大宽度需在 960–1920 px 之间。";
    return false;
  }
  if (!/^([01]?\d|2[0-3]):[0-5]\d~([01]?\d|2[0-3]):[0-5]\d$/.test(draft.light_hours)) {
    error.value = "浅色时段格式应为 5:00~19:00。";
    return false;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(draft.accent_light) || !/^#[0-9a-fA-F]{6}$/.test(draft.accent_dark)) {
    error.value = "主题色请填写完整的六位 HEX 色值。";
    return false;
  }
  return true;
}

async function saveConfig() {
  error.value = "";
  notice.value = "";
  if (!validateDraft()) return;
  saving.value = true;
  try {
    // Re-read before writing so unrelated settings changed in another tab are preserved.
    const latestResponse = await axiosInstance.get<ConfigResponse>(endpoint);
    const latest = structuredClone(latestResponse.data.data);
    latest.appearance ??= {};
    Object.assign(latest.appearance, {
      color_mode: draft.color_mode,
      light_hours: draft.light_hours,
      content_width: draft.content_width,
      accent_light: draft.accent_light,
      accent_dark: draft.accent_dark,
    });
    await axiosInstance.put(endpoint, latest);
    const verifyResponse = await axiosInstance.get<ConfigResponse>(endpoint);
    const saved = verifyResponse.data.data.appearance ?? {};
    const matches =
      saved.color_mode === draft.color_mode &&
      saved.light_hours === draft.light_hours &&
      Number(saved.content_width) === Number(draft.content_width) &&
      saved.accent_light === draft.accent_light &&
      saved.accent_dark === draft.accent_dark;
    if (!matches) throw new Error("Halo 已返回配置，但重新读取结果与提交值不一致。");
    notice.value = "设置已保存，并已从 Halo 重新读取确认。刷新前台页面即可查看效果。";
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : "保存主题配置失败";
  } finally {
    saving.value = false;
  }
}

onMounted(loadConfig);
</script>

<template>
  <main class="joe-neo-studio" :style="previewStyle">
    <header class="studio-heading">
      <div>
        <p class="eyebrow">JOE NEO / THEME STUDIO</p>
        <h1>主题工作台</h1>
        <p class="intro">把常用外观控制集中在这里。完整的 13 组主题设置仍保留 Halo 原生表单。</p>
      </div>
      <a class="native-link" href="/console/theme/settings/appearance?theme=theme-joe-neo">打开 Halo 完整设置 ↗</a>
    </header>

    <div v-if="loading" class="state-panel" role="status">正在读取 Halo 主题配置…</div>
    <div v-else-if="!configLoaded" class="state-panel state-error" role="alert">
      <strong>暂时无法读取主题配置</strong>
      <p>{{ error }}</p>
      <button type="button" @click="loadConfig">重试</button>
    </div>

    <template v-else>
      <section class="studio-overview">
        <div class="overview-copy">
          <span class="status-dot"></span>
          <span>已连接 Halo 主题配置</span>
          <span class="version">Halo 2.28.1+</span>
        </div>
        <div class="overview-note">配置通过 Halo 官方 JSON Config API 保存，不写入浏览器本地存储。</div>
      </section>

      <div class="studio-grid">
        <section class="studio-card appearance-card">
          <div class="card-heading">
            <div>
              <p class="eyebrow">01 / APPEARANCE</p>
              <h2>外观与色彩</h2>
              <p>设置全站明暗模式、主题强调色和内容宽度。</p>
            </div>
            <span class="card-mark">A</span>
          </div>

          <div class="field">
            <label for="studio-mode">颜色模式</label>
            <select id="studio-mode" v-model="draft.color_mode">
              <option value="user">访客切换</option>
              <option value="auto">按时段自动</option>
              <option value="light">始终浅色</option>
              <option value="dark">始终暗黑</option>
            </select>
          </div>
          <div v-if="draft.color_mode === 'auto'" class="field">
            <label for="studio-hours">浅色时段</label>
            <input id="studio-hours" v-model.trim="draft.light_hours" placeholder="5:00~19:00">
            <small>时段外自动使用暗黑模式。</small>
          </div>
          <div class="field">
            <label for="studio-width">内容最大宽度</label>
            <div class="input-suffix">
              <input id="studio-width" v-model.number="draft.content_width" type="number" min="960" max="1920" step="10">
              <span>px</span>
            </div>
          </div>
          <div class="color-fields">
            <div class="field">
              <label for="studio-light">浅色主题色</label>
              <div class="color-input">
                <input id="studio-light" v-model="draft.accent_light" type="color">
                <code>{{ draft.accent_light }}</code>
              </div>
            </div>
            <div class="field">
              <label for="studio-dark">暗黑主题色</label>
              <div class="color-input">
                <input id="studio-dark" v-model="draft.accent_dark" type="color">
                <code>{{ draft.accent_dark }}</code>
              </div>
            </div>
          </div>

          <div class="preview">
            <div class="preview-top"><span>LIVE PREVIEW</span><span>JOE NEO</span></div>
            <div class="preview-body">
              <div class="preview-line"></div>
              <strong>让内容回到主角</strong>
              <p>清晰、克制、有辨识度的阅读体验。</p>
              <button type="button">主题按钮</button>
            </div>
          </div>
          <div class="card-actions">
            <button class="primary-button" type="button" :disabled="saving" @click="saveConfig">
              {{ saving ? "正在保存…" : "保存外观设置" }}
            </button>
            <button class="text-button" type="button" :disabled="saving" @click="loadConfig">重新载入</button>
          </div>
        </section>

        <section class="studio-card navigation-card">
          <div class="card-heading">
            <div>
              <p class="eyebrow">02 / CONFIGURATION</p>
              <h2>主题配置</h2>
              <p>按使用场景进入原生设置组，所有现有字段继续可用。</p>
            </div>
            <span class="card-mark">13</span>
          </div>
          <nav class="setting-links" aria-label="主题设置分组">
            <a href="/console/theme/settings/navbar?theme=theme-joe-neo"><span><b>导航与菜单</b><small>Logo、菜单、音乐与控制中心</small></span><i>↗</i></a>
            <a href="/console/theme/settings/home?theme=theme-joe-neo"><span><b>首页布局</b><small>大图、精选推荐、文章列表与分页</small></span><i>↗</i></a>
            <a href="/console/theme/settings/post?theme=theme-joe-neo"><span><b>文章阅读</b><small>目录、正文、代码块与交互</small></span><i>↗</i></a>
            <a href="/console/theme/settings/aside?theme=theme-joe-neo"><span><b>侧边栏</b><small>博主资料、组件与内容卡片</small></span><i>↗</i></a>
            <a href="/console/theme/settings/footer?theme=theme-joe-neo"><span><b>页脚与站点信息</b><small>版权、运行时间与链接</small></span><i>↗</i></a>
            <a href="/console/theme/settings/pages?theme=theme-joe-neo"><span><b>独立页面</b><small>关于、友链、留言与自定义页面</small></span><i>↗</i></a>
            <a href="/console/theme/settings/seo?theme=theme-joe-neo"><span><b>SEO 与分享</b><small>结构化数据、分享和搜索展示</small></span><i>↗</i></a>
            <a href="/console/theme/settings/effects?theme=theme-joe-neo"><span><b>动效与特效</b><small>切页、动画与加载反馈</small></span><i>↗</i></a>
          </nav>
          <a class="all-settings" href="/console/theme/settings/appearance?theme=theme-joe-neo">查看全部设置分组 <span>→</span></a>
        </section>
      </div>

      <p v-if="notice" class="feedback feedback-success" role="status">{{ notice }}</p>
      <p v-if="error" class="feedback feedback-error" role="alert">{{ error }}</p>
      <footer class="studio-footnote">Joe Neo Studio · 当前页面是快捷工作台；未展示的设置项不会被重置或覆盖。</footer>
    </template>
  </main>
</template>

<style>
@layer halo-plugins.theme-joe-neo {
  .joe-neo-studio {
    --studio-ink: var(--ui-color-foreground, #252a32);
    --studio-muted: var(--ui-color-foreground-secondary, #77808c);
    --studio-border: var(--ui-color-border, #e5e8ed);
    --studio-surface: var(--ui-color-surface, #fff);
    --studio-soft: var(--ui-color-surface-subtle, #f5f7fa);
    max-width: 1160px;
    margin: 0 auto;
    padding: 28px 32px 48px;
    color: var(--studio-ink);
  }
  .joe-neo-studio * { box-sizing: border-box; }
  .joe-neo-studio .studio-heading { display:flex; align-items:flex-end; justify-content:space-between; gap:24px; margin-bottom:24px; }
  .joe-neo-studio .eyebrow { margin:0 0 8px; color:var(--studio-muted); font-size:10px; font-weight:700; letter-spacing:.14em; }
  .joe-neo-studio h1 { margin:0; font-size:28px; font-weight:700; letter-spacing:-.04em; }
  .joe-neo-studio .intro { margin:8px 0 0; color:var(--studio-muted); font-size:13px; }
  .joe-neo-studio .native-link,.joe-neo-studio .all-settings { color:var(--ui-color-primary,#2563eb); font-size:13px; text-decoration:none; }
  .joe-neo-studio .studio-overview { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:18px; padding:13px 16px; border:1px solid var(--studio-border); border-radius:12px; background:var(--studio-surface); }
  .joe-neo-studio .overview-copy { display:flex; align-items:center; gap:9px; font-size:12px; font-weight:600; }
  .joe-neo-studio .status-dot { width:7px; height:7px; border-radius:50%; background:#16a36a; box-shadow:0 0 0 3px rgb(22 163 106 / 12%); }
  .joe-neo-studio .version { padding:3px 7px; border-radius:5px; color:var(--studio-muted); background:var(--studio-soft); font-size:10px; }
  .joe-neo-studio .overview-note { color:var(--studio-muted); font-size:11px; }
  .joe-neo-studio .studio-grid { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(320px,.85fr); gap:18px; align-items:start; }
  .joe-neo-studio .studio-card { min-width:0; padding:22px; border:1px solid var(--studio-border); border-radius:14px; background:var(--studio-surface); }
  .joe-neo-studio .card-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:20px; }
  .joe-neo-studio h2 { margin:0; font-size:17px; font-weight:700; }
  .joe-neo-studio .card-heading p:last-child { margin:6px 0 0; color:var(--studio-muted); font-size:12px; line-height:1.6; }
  .joe-neo-studio .card-mark { display:grid; place-items:center; flex:none; width:36px; height:36px; border-radius:10px; color:var(--studio-light); background:color-mix(in srgb,var(--studio-light) 10%,transparent); font-size:12px; font-weight:800; }
  .joe-neo-studio .field { display:grid; gap:7px; margin:0 0 16px; }
  .joe-neo-studio label { color:var(--studio-ink); font-size:12px; font-weight:600; }
  .joe-neo-studio input:not([type=color]),.joe-neo-studio select { width:100%; min-height:38px; padding:0 11px; border:1px solid var(--studio-border); border-radius:7px; color:var(--studio-ink); background:var(--studio-surface); font:inherit; font-size:13px; }
  .joe-neo-studio input:focus,.joe-neo-studio select:focus { outline:2px solid color-mix(in srgb,var(--studio-light) 25%,transparent); border-color:var(--studio-light); }
  .joe-neo-studio small { color:var(--studio-muted); font-size:11px; }
  .joe-neo-studio .input-suffix { display:flex; align-items:center; gap:10px; }
  .joe-neo-studio .input-suffix input { flex:1; }
  .joe-neo-studio .input-suffix span { color:var(--studio-muted); font-size:12px; }
  .joe-neo-studio .color-fields { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .joe-neo-studio .color-input { display:flex; align-items:center; gap:9px; min-height:38px; }
  .joe-neo-studio input[type=color] { width:42px; height:34px; padding:3px; border:1px solid var(--studio-border); border-radius:7px; background:var(--studio-surface); cursor:pointer; }
  .joe-neo-studio code { color:var(--studio-muted); font-size:11px; }
  .joe-neo-studio .preview { overflow:hidden; margin-top:4px; border:1px solid var(--studio-border); border-radius:10px; background:#f4f6f9; }
  .joe-neo-studio .preview-top { display:flex; justify-content:space-between; padding:9px 12px; color:#6b7280; background:#e9edf2; font-size:9px; font-weight:700; letter-spacing:.1em; }
  .joe-neo-studio .preview-body { padding:20px; background:linear-gradient(135deg,#fff 0%,#f4f7fb 100%); }
  .joe-neo-studio .preview-line { width:26px; height:3px; margin-bottom:13px; border-radius:2px; background:var(--studio-light); }
  .joe-neo-studio .preview-body strong { display:block; color:#252a32; font-size:18px; }
  .joe-neo-studio .preview-body p { margin:6px 0 14px; color:#77808c; font-size:11px; }
  .joe-neo-studio .preview-body button { padding:7px 12px; border:0; border-radius:6px; color:white; background:var(--studio-light); font-size:11px; }
  .joe-neo-studio .card-actions { display:flex; align-items:center; gap:14px; margin-top:18px; }
  .joe-neo-studio .primary-button,.joe-neo-studio .state-panel button { min-height:38px; padding:0 16px; border:0; border-radius:7px; color:#fff; background:var(--ui-color-primary,#2563eb); font-size:12px; font-weight:600; cursor:pointer; }
  .joe-neo-studio button:disabled { opacity:.55; cursor:wait; }
  .joe-neo-studio .text-button { border:0; color:var(--studio-muted); background:transparent; font-size:12px; cursor:pointer; }
  .joe-neo-studio .setting-links { display:grid; gap:0; }
  .joe-neo-studio .setting-links a { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:13px 2px; border-bottom:1px solid var(--studio-border); color:var(--studio-ink); text-decoration:none; }
  .joe-neo-studio .setting-links a:first-child { padding-top:0; }
  .joe-neo-studio .setting-links a:last-child { border-bottom:0; }
  .joe-neo-studio .setting-links b,.joe-neo-studio .setting-links small { display:block; }
  .joe-neo-studio .setting-links b { font-size:12px; }
  .joe-neo-studio .setting-links small { margin-top:4px; color:var(--studio-muted); font-size:10px; }
  .joe-neo-studio .setting-links i { color:var(--studio-muted); font-size:14px; font-style:normal; }
  .joe-neo-studio .all-settings { display:flex; justify-content:space-between; margin-top:12px; padding-top:14px; border-top:1px solid var(--studio-border); }
  .joe-neo-studio .feedback { margin:16px 0 0; padding:12px 14px; border-radius:8px; font-size:12px; }
  .joe-neo-studio .feedback-success { color:#087443; background:#eaf8f0; }
  .joe-neo-studio .feedback-error,.joe-neo-studio .state-error { color:#a52b2b; background:#fff0f0; }
  .joe-neo-studio .state-panel { padding:28px; border:1px solid var(--studio-border); border-radius:12px; color:var(--studio-muted); background:var(--studio-surface); font-size:13px; }
  .joe-neo-studio .state-panel p { margin:8px 0 14px; }
  .joe-neo-studio .studio-footnote { margin-top:18px; color:var(--studio-muted); font-size:10px; }
  @media (max-width:850px) {
    .joe-neo-studio { padding:22px 20px 36px; }
    .joe-neo-studio .studio-grid { grid-template-columns:1fr; }
    .joe-neo-studio .studio-heading,.joe-neo-studio .studio-overview { align-items:flex-start; flex-direction:column; }
  }
  @media (max-width:520px) {
    .joe-neo-studio { padding:18px 14px 28px; }
    .joe-neo-studio h1 { font-size:23px; }
    .joe-neo-studio .studio-card { padding:17px; }
    .joe-neo-studio .color-fields { grid-template-columns:1fr; gap:0; }
  }
}
</style>
