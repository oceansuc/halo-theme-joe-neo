# Joe Neo Phase 4 — Halo 2.28.1 最终包运行回归报告

- 日期：2027-01-01
- 分支：`phase-4/source-integration-plan`
- 被测提交：`1876a6abd672f14cd4b1e72b588619d1fa29fa99`
- Halo：`2.28.1`（固定镜像 digest，见工作流）
- 运行结果：**通过**
- Actions：[#53104960901](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960901)
- 构建/静态检查 Actions：[#53104960891](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960891)
- 运行证据 Artifact：[#18388046684](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960901/artifacts/18388046684)

## 1. 构建与包验证

同一提交的 install/check/test/build 工作流全部通过：

1. pnpm frozen-lockfile 安装依赖；
2. Astro 与 UI plugin 类型检查；
3. 项目单元测试；
4. 模板、UI plugin 和 Halo 主题包生产构建；
5. 生成包内容检查；
6. 构建证据上传。

Halo runtime 工作流也通过安装包身份检查、Playwright/Chromium 安装、5 个插件下载与 SHA256 校验、临时 Halo 容器启动及最终回归。

## 2. 安装与主题设置

- Joe Neo 主题包安装并激活，激活主题 ID 为 `theme-joe-neo`。
- 主题设置成功加载。
- `appearance.content_width` 设置变更为测试值 1427，前台生效后恢复原值。
- 本测试使用临时隔离 Halo 容器，不触碰用户生产实例。

## 3. 页面渲染

18 个页面入口全部返回 HTTP 200：

- 首页、归档、分类、标签；
- Links、Moments、Moment detail、Photos、Photo detail；
- 分类详情、标签详情、作者详情；
- 文章、普通单页；
- about、leaving、links、friends 四个自定义页面。

不存在的测试路由按预期返回 HTTP 404。

## 4. 插件、RSS 与交互

- 5 个固定版本 Halo 插件下载并通过 SHA256 校验。
- PluginLinks RSS fixture 成功拉取 1 条数据，`partialFailure=false`；公开 Feed 和 friends 页面断言通过。
- 搜索组件成功打开并找到已发布测试文章。
- 收藏保存与取消收藏通过；存储键为 `joe-neo:bookmarks`。
- Halo 点赞请求返回 HTTP 200，目标为测试文章。
- Comment Widget 成功提交匿名测试评论，HTTP 200。
- 测试验证覆盖插件模板覆盖和 Photo detail fallback。

## 5. 浏览器与网络诊断

- `themeAssetFailures: []`
- `sameOriginHttpFailures: []`
- `pageErrors: []`
- `consoleErrors` 中两条 404 均对应专门访问的不存在路由。
- 点赞请求记录中存在一次 `net::ERR_ABORTED`，但同一 POST 已记录 HTTP 200 response，业务断言 `requestAccepted=true`。因此记录为浏览器请求生命周期诊断项，不判定为点赞业务失败，也不声称网络日志完全无异常。

## 6. 修复记录

上一轮 runtime 回归误用旧存储键 `joe-next:bookmarks`，导致收藏断言失败。核对 Joe Neo 源码后确认其真实键为 `joe-neo:bookmarks`。本次只修正 harness 中 3 处旧键引用，没有改动主题收藏功能。修复提交为本报告所列被测提交。

## 7. 结论与范围

**Phase D 的 install/check/test/build/主题包内容检查通过；Phase E 的 Halo 2.28.1 安装、页面、设置、插件、RSS 和核心交互回归通过。**

本报告证明当前被测提交在固定 Halo 2.28.1 CI 环境下通过上述测试，不代表对所有第三方插件版本、生产环境反向代理/缓存组合或所有浏览器版本完成兼容性认证。当前仍不合并到 `main`、不发布正式版本。
