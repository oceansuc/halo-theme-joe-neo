# Joe Neo Phase 4 — Halo 2.28.1 最终包运行回归报告

- 日期：2027-01-01
- 分支：`phase-4/source-integration-plan`
- 首轮完整构建/运行被测提交：`1876a6abd672f14cd4b1e72b588619d1fa29fa99`
- 最新触发规则复测提交：`fa45fa523085b8c7e269c3c7eb3ad3b0c906cff5`
- Halo：`2.28.1`（固定镜像 digest，见工作流）
- 运行结果：**通过**
- Actions：[#53104960901](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960901)
- 构建/静态检查 Actions：[#53104960891](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960891)
- 首轮运行证据 Artifact：[#18388046684](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53104960901/artifacts/18388046684)
- 最新复测 Actions：[#53105650332](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53105650332)
- 最新复测 Artifact：[#18388526118](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53105650332/artifacts/18388526118)
- 最新 CI 调整后复测 Actions：[#53106420095](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106420095)
- 最新运行 Artifact：[#18388685815](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106420095/artifacts/18388685815)
- 双次 clean-build 验证 Actions：[#53106402786](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106402786)
- 双次构建证据 Artifact：[#18387419484](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106402786/artifacts/18387419484)
- Phase F 最终构建 Actions：[#53107063615](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615)
- Phase F 最终构建 Artifact：[#18388926940](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615/artifacts/18388926940)
- Thymeleaf cache enabled 最终运行 Actions：[#53107011779](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779)
- Thymeleaf cache enabled 运行 Artifact：[#18389110625](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779/artifacts/18389110625)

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


## 8. 工作流触发规则复测（2027-01-01）

为避免主题源码、资源、Astro integrations、UI 插件、构建脚本、依赖清单或主题元数据变更时漏掉 Halo 回归，已扩展 `.github/workflows/phase-4-joe-neo-halo-runtime.yml` 的 push path filters。修正后由提交 `fa45fa523085b8c7e269c3c7eb3ad3b0c906cff5` 自动触发 Actions #53105650332。

- Job `halo-runtime`：completed / success。
- install and build、主题包身份检查、Playwright/Chromium、5 个插件下载及 SHA256 校验、隔离 Halo 启动、Joe Neo Halo 回归、证据上传全部成功。
- 18 个正常页面入口 HTTP 200；missing route HTTP 404（预期）。
- `themeAssetFailures: []`、`sameOriginHttpFailures: []`、`pageErrors: []`。
- 搜索、收藏/取消收藏、点赞 HTTP 200、匿名评论 HTTP 200 均通过；点赞仍保留一次浏览器 `net::ERR_ABORTED` 生命周期诊断。
- 两条 console 404 均对应专门访问的 missing route。

本轮为最新构建/运行工作流调整后的实际复测。Halo runtime job 全部步骤成功，页面、插件、RSS、设置和交互结果与前述通过基线一致。点赞请求仍有一次 `net::ERR_ABORTED` 诊断记录，但对应 POST HTTP 200 且 `requestAccepted=true`；两条 console 404 均为预期 missing-route 测试。

## 9. 双次独立 clean build 与最新回归（2027-01-01）

### 构建验证 Actions #53106402786

- frozen-lockfile 依赖安装成功。
- Astro/UI plugin 类型检查和单元测试成功。
- 第一次生产构建完成，保存 `templates/`、`ui-plugin/dist/` 和解压后的 ZIP 内容清单及 SHA-256。
- 删除生成目录后执行第二次构建。
- 两次 `templates/` 文件路径与 SHA-256 完全一致。
- 两次 `ui-plugin/dist/` 文件路径与 SHA-256 完全一致。
- 两次最终 ZIP 解压内容的文件路径与 SHA-256 完全一致。
- 最终包身份和关键文件检查通过；ZIP SHA-256：`b0255bf7fdc10d394af72fbcda54c320a924ce424dffe4226c7dfd3375a85bab`。
- 结论：两次独立 clean build 的内容可重复性验收通过。Artifact：[#18387419484](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106402786/artifacts/18387419484)。

### Halo runtime Actions #53106420095

- `halo-runtime` job completed / success。
- 主题包身份检查、Playwright/Chromium 安装、5 个固定插件下载与 SHA256 校验、隔离 Halo 启动及回归脚本全部成功。
- 18 个正常页面入口 HTTP 200；missing route HTTP 404（预期）。
- `themeAssetFailures: []`、`sameOriginHttpFailures: []`、`pageErrors: []`。
- 搜索、收藏/取消收藏、点赞 HTTP 200、匿名评论 HTTP 200 通过。
- 仍记录一次点赞 POST `net::ERR_ABORTED` 浏览器生命周期诊断；对应业务断言 `requestAccepted=true`、HTTP 200。两条 console 404 均来自预期 missing-route 测试。
- Artifact：[#18388685815](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53106420095/artifacts/18388685815)。

工作流与主题源码均未部署到用户生产 Halo 实例。


## 10. Phase F 最终包验证：README 署名声明与 Thymeleaf 缓存开启（2027-01-01）

### 构建与包声明 Actions #53107063615

- frozen-lockfile 安装、Astro/UI plugin 类型检查、单元测试通过。
- 两次独立 clean build 完成；templates/、ui-plugin/dist/、解压 ZIP 文件路径与 SHA-256 清单一致。
- 最终安装包：dist/theme-joe-neo-1.7.0.zip。
- 包内 LICENSE 含 Creative Commons 许可文本；包内 README.md 含上游作者 Handsome&Jevon、固定来源说明及第三方资产/依赖 NOTICE 保留要求。
- ZIP SHA-256：d936b175c5e6287e815109604c64de5dbf43b2f6ef054058db69d832436d7394。
- Artifact：[#18388926940](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615/artifacts/18388926940)。

### Halo runtime Actions #53107011779（Thymeleaf cache enabled）

- 环境明确设置 SPRING_THYMELEAF_CACHE=true。
- Halo 2.28.1 隔离实例中安装并启用 Joe Neo；主题设置 appearance.content_width 测试值 1427 保存、生效并恢复。
- 18 个正常页面入口 HTTP 200；missing route HTTP 404（预期）。
- PluginLinks RSS fixture 成功拉取；搜索、收藏/取消收藏、点赞、匿名评论通过。
- 5 个固定版本插件下载并通过 SHA256 校验。
- themeAssetFailures: []、sameOriginHttpFailures: []、pageErrors: []。
- 点赞仍记录一次 net::ERR_ABORTED 浏览器生命周期诊断，但同一 POST 的 HTTP 200 response 已记录，业务断言 requestAccepted=true。两条 console 404 均为专门访问 missing route 的预期结果。
- Runtime job completed / success；Artifact：[#18389110625](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779/artifacts/18389110625)。

本轮验证覆盖默认 Halo ZIP 中的 README 与 LICENSE 实际内容；独立 NOTICE 和 LICENSE.JOE-NEXT 保留在源码仓库。此项不是对全部第三方资源/依赖完成 SBOM 或逐项许可审计的声明。
