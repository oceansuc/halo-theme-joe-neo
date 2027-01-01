# Joe Neo 阶段 3：Halo 2.28.1 实际安装与页面渲染验证

- 日期：2027-01-01
- 隔离分支：`phase-3/template-roundtrip`
- Halo 镜像：`halohub/halo:2.28.1`
- 镜像 digest：`sha256:394132be9231b0a12c44c91a3394b97016e8a449a50cb8af810f18ec1f0a7f36`
- Joe Next 源码 commit：`5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 安装主题包：`theme-joe-next-1.0.5.zip`（4,139,976 bytes）
- CI：[run #8](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53067698051)
- 测试 artifact：[halo-2.28.1-integration](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53067698051/artifacts/18371599028)

## 1. 测试环境

- GitHub Actions 独立 runner。
- 全新 Halo 2.28.1 容器，使用临时默认 H2 数据库。
- 初始化一个临时管理员和测试站点。
- 关闭 Thymeleaf 模板缓存，便于测试环境验证模板更新。
- 启用 Basic Auth 仅用于隔离 CI 的 API 自动化，不代表生产部署建议。
- 主题 ZIP 通过 Halo 2.28.1 Console API 安装并激活。
- 使用 Playwright Chromium 进行桌面和移动端浏览器访问。

测试不连接用户生产站点，不使用用户的真实 Halo 数据、凭据或数据库。

## 2. 安装与主题设置

| 检查项 | 结果 |
|---|---|
| Halo 2.28.1 启动 | PASS |
| 完成初始站点设置 | PASS |
| 安装 `theme-joe-next-1.0.5.zip` | PASS |
| 安装后的主题名 | `theme-joe-next` |
| 激活主题 | PASS |
| 读取主题设置定义 | PASS |

## 3. 测试数据

通过 Halo Console API 创建并发布：
- 测试文章：`joe-neo-smoke-post`
- 测试独立页面：`joe-neo-smoke-page`

Halo 返回的实际永久链接：
- 文章：`/archives/joe-neo-smoke-post`
- 页面：`/joe-neo-smoke-page`

## 4. 核心页面渲染结果

| 页面 | HTTP | 结果 |
|---|---:|---|
| 首页 `/` | 200 | PASS |
| 文章归档 `/archives` | 200 | PASS |
| 分类列表 `/categories` | 200 | PASS |
| 标签列表 `/tags` | 200 | PASS |
| 测试文章 | 200 | PASS |
| 测试独立页面 | 200 | PASS |
| 自定义页面「关于我」(`page_about.html`) | 200 | PASS |
| 自定义页面「留言板」(`page_leaving.html`) | 200 | PASS |
| 自定义页面「友链」(`page_links.html`) | 200 | PASS（无 PluginLinks 时的降级分支） |
| 自定义页面「朋友圈」(`page_friends.html`) | 200 | PASS（无 PluginLinks 时的降级分支） |
| 不存在的路由 | 404 | PASS，使用主题 404 页面 |

所有测试页面均未发现 Thymeleaf `TemplateInputException`、SpringEL 解析错误、模板解析错误或 HTTP 500。

## 5. 浏览器和静态资源

| 检查项 | 结果 |
|---|---:|
| 主题静态资源 HTTP 失败 | 0 |
| JavaScript pageerror | 0 |
| 桌面首页截图 | 已生成 |
| 文章页截图 | 已生成 |
| 独立页面截图 | 已生成 |
| 移动端首页截图 | 已生成 |

**待跟进：** Playwright 记录到 2 条通用的浏览器 Console 404 消息。它们没有被归类为 `/themes/theme-joe-next/` 主题静态资源失败；目前没有记录到具体请求 URL，因此暂不将其判定为无害。后续应增加同源失败请求 URL 追踪，定位来源后再关闭此项。

## 6. 当前覆盖边界

本轮真实 Halo 渲染覆盖首页、归档、分类列表、标签列表、文章、默认独立页面、4 个自定义页面模板和 404。以下尚未通过真实页面调用验收：
- `author.html`、`category.html`、`tag.html` 的真实数据路由。
- `page_links.html`、`page_friends.html` 已验证未安装 PluginLinks 时的降级分支；安装 PluginLinks 后的实际数据展示仍未测试。
- 插件专用页面 `moment`、`moments`、`photos`、`links`、`equipments`。
- `layout.html` 作为第三方插件页面 fragment 被实际调用的场景。
- 主题设置保存/修改后的页面行为。
- 评论提交、搜索、点赞、收藏等交互的端到端回归。

本次测试验证了 `layout.html` 在构建输出中存在且保留 `th:fragment` / `th:replace`，但没有安装使用该 fragment 的第三方页面插件，因此不能将 fragment 运行时调用标记为已通过。

## 7. 阶段结论

**Halo 2.28.1 已成功安装并启用 Joe Next 主题包，核心路由页面真实渲染通过。** 本轮证明当前 Joe Next Astro 生成的主题包能够被 Halo 2.28.1 安装、激活和用于核心页面渲染。

这仍然只是隔离集成 smoke test，不代表所有模板路由、所有插件页面和所有交互都完成验收。

下一步应定位两条浏览器 Console 404，再扩展 category/tag/author 数据路由和插件专用页面、fragment 调用；之后再决定阶段 2 构建架构修订和 Joe Neo 正式源码迁移。
