# Joe Neo 阶段 3：Halo 2.28.1 实际安装与页面渲染验证

- 日期：2027-01-01
- 隔离分支：`phase-3/template-roundtrip`
- Halo 镜像：`halohub/halo:2.28.1`
- 镜像 digest：`sha256:394132be9231b0a12c44c91a3394b97016e8a449a50cb8af810f18ec1f0a7f36`
- Joe Next 源码 commit：`5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 安装主题包：`theme-joe-next-1.0.5.zip`（4,139,976 bytes）
- 最近一次完整 CI：[run 53075377670](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53075377670)
- Halo 集成 artifact：[halo-2.28.1-integration](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53075377670/artifacts/18375498604)
- Joe Next 构建 artifact：[joe-next-full-astro-build](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53075377670/artifacts/18374808998)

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
- 测试分类：`joe-neo-ci-category`
- 测试标签：`joe-neo-ci-tag`
- 测试文章：`joe-neo-smoke-post`，同时关联上述分类和标签。
- 测试独立页面：`joe-neo-smoke-page`
- 自定义页面：about、leaving、links、friends 四个模板。

Halo 返回的实际永久链接：
- 文章：`/archives/joe-neo-smoke-post`
- 页面：`/joe-neo-smoke-page`

## 4. 核心页面及详情路由

最近一次 CI run 53075377670 中，下列路由均得到预期 HTTP 状态：

| 页面 | HTTP | 结果 |
|---|---:|---|
| 首页 `/` | 200 | PASS |
| 文章归档 `/archives` | 200 | PASS |
| 分类列表 `/categories` | 200 | PASS |
| 标签列表 `/tags` | 200 | PASS |
| 分类详情 `/categories/joe-neo-ci-category` | 200 | PASS |
| 标签详情 `/tags/joe-neo-ci-tag` | 200 | PASS |
| 作者详情 `/authors/joe-neo-ci` | 200 | PASS |
| 测试文章 | 200 | PASS |
| 测试独立页面 | 200 | PASS |
| 自定义页面「关于我」(`page_about.html`) | 200 | PASS |
| 自定义页面「留言板」(`page_leaving.html`) | 200 | PASS |
| 自定义页面「友链」(`page_links.html`) | 200 | PASS（未安装 PluginLinks 的降级分支） |
| 自定义页面「朋友圈」(`page_friends.html`) | 200 | PASS（未安装 PluginLinks 的降级分支） |
| 不存在的路由 | 404 | PASS，使用主题 404 页面 |

所有测试页面均未发现 Thymeleaf `TemplateInputException`、SpringEL 解析错误、模板解析错误或 HTTP 500。

## 5. 浏览器和静态资源

| 检查项 | 结果 |
|---|---:|
| 主题静态资源 HTTP 失败 | 0 |
| 非预期同源 HTTP 失败 | 0 |
| 同源请求失败 | 0 |
| JavaScript pageerror | 0 |
| 桌面首页截图 | 已生成 |
| 文章页截图 | 已生成 |
| 独立页面截图 | 已生成 |
| 移动端首页截图 | 已生成 |

### Console 404 的定位结果

Playwright 记录到 2 条通用的浏览器 Console 404 消息。通过新增 console location、同源 response 和 requestfailed 追踪后，确认两条消息的 location URL 都是测试脚本主动访问的不存在路由：

`/__joe_neo_halo_2_28_1_missing_route__`

因此这是 404 路由测试本身产生的预期浏览器消息，不是主题资源缺失。除此之外，同源 HTTP 失败、请求失败、主题资源失败和 JavaScript pageerror 均为 0。此项已定位，不再作为未知 Console 故障。

## 6. 插件和 fragment 覆盖边界

### 已完成的插件源码与版本审查（未等于运行验收）

已核对以下候选官方插件的发布版本、JAR 资源和 manifest 最低 Halo 版本：

| 插件 | 固定候选版本 | Manifest 最低 Halo 版本 | 当前状态 |
|---|---:|---:|---|
| PluginLinks | 2.6.0 | 2.28.0 | 已审查，尚未安装到 CI 测试实例 |
| PluginMoments | 1.20.1 | 2.28.0 | 已审查，尚未安装到 CI 测试实例 |
| PluginPhotos | 2.2.1 | 2.28.0 | 已审查，尚未安装到 CI 测试实例 |
| 装备管理插件 `equipment` | 1.1.1 | 2.22.0 | 源码 manifest 已检查；未找到可核验的 GitHub Release JAR 资产，尚未安装 |

PluginLinks 的 `page_links.html` 和 `page_friends.html` 已只验证“插件不可用”的降级分支。插件可用时的 Finder 真实数据路径仍未运行验收。朋友圈数据还依赖 PluginLinks 的“公开 RSS 订阅动态”设置；默认关闭时 Finder 返回空列表，不能将其标记为真实 RSS 数据验收通过。

旧版独立 PluginFriends 已归档；Joe Next 当前朋友圈页面是普通自定义页面模板，数据来自 PluginLinks 的 `linkFeedFinder`，因此此轮不把已归档 PluginFriends 作为必要依赖。

### 已找到实际 fragment 调用模板，尚未完成运行时验收

已核对以下官方插件源码模板使用：

`th:replace="~{layout :: html(head = ~{::head}, content = ~{::content})}"`

- PluginMoments 1.20.1 的 `moment.html`。
- PluginPhotos 2.2.1 的 `photo.html`。
- PluginLinks 2.6.0 的 `links.html`。

Joe Next 提供独立的 `templates/layout.html`，声明 `th:fragment="html (head, content)"`。源码层面已找到能触发实际 fragment 解析的候选插件页面，但 CI 尚未安装这些插件，因此**第三方页面调用 `layout.html` 的运行时结果仍未验收**。

## 7. 尚未验收的项目

- PluginLinks 安装启用后的 `/links`、自定义 `page_links.html` 和 `page_friends.html` 实际数据展示。
- PluginMoments 的 `/moments` 和 `/moments/{name}`，尤其 `moment.html` 对 `layout.html` 的真实调用。
- PluginPhotos 的 `/photos` 和 `/photos/{name}`，尤其 `photo.html` 对 `layout.html` 的真实调用。
- 装备管理插件 `/equipments`；需先确定可核验的固定 JAR 来源和校验值。
- 主题设置修改、保存及前台行为。
- 评论提交、搜索、点赞、收藏等完整交互。
- Halo Thymeleaf 缓存开启时的生产式回归。
- Joe Neo 自己的主题源码迁移和打包；目前成功安装的是 Joe Next 测试包，并非 Joe Neo 正式主题。

任何尚未执行的测试不得标记为 PASS。

## 8. 阶段结论

**Halo 2.28.1 已成功安装并启用 Joe Next 主题包，核心路由、分类/标签/作者详情路由和 4 个自定义页面模板真实渲染通过。** 本轮还将之前两条 Console 404 确认为预期的不存在路由测试消息。

这仍然只是隔离集成测试，不代表第三方插件页面、运行时 fragment、设置保存和用户交互已经验收通过。当前仍未导入 Joe Next 正式源码到 Joe Neo 仓库，也未修改 `main`。
