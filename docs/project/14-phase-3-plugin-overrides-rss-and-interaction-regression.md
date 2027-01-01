# 阶段 3：主题覆盖模板、RSS 与交互回归报告

- 验证日期：2027-01-01
- 验证分支：`phase-3/parser-adapter-hardening`
- Joe Next 源码基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- Halo：`halohub/halo:2.28.1`
- 测试方式：GitHub Actions 中两个独立、临时 Halo 实例；临时 H2 数据库；不连接生产博客数据库。
- 成功基线运行：[GitHub Actions #53086053424](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53086053424)
- 证据包：[halo-2.28.1-runtime-and-plugin-fragment](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53086053424/artifacts/18380381071)

## 1. 验证边界

固定 Halo 镜像 digest：

`sha256:394132be9231b0a12c44c91a3394b97016e8a449a50cb8af810f18ec1f0a7f36`

Joe Next 标准主题包使用完整构建产物 `theme-joe-next-1.0.5.zip`，没有移除模板或修改源码。验证插件及固定版本：

| 插件 | 版本 |
|---|---:|
| PluginLinks | 2.6.0 |
| PluginMoments | 1.20.1 |
| PluginPhotos | 2.2.1 |
| PluginSearchWidget | 1.8.0 |
| PluginCommentWidget | 3.6.0 |

工作流下载并核验全部五个 JAR 的 SHA-256。Halo 镜像内置版本与固定版本不一致时，测试脚本通过 Halo 插件升级 API 更新到固定版本，随后再次检查版本与启用状态。

两种模板模式分开执行：

1. **Plugin JAR fallback 模式**：测试副本仅移除 Joe Next 的四个同名路由覆盖模板（`links.html`、`moment.html`、`moments.html`、`photos.html`），强制 Halo 使用插件 JAR 内置模板，验证其调用主题 `layout.html` fragment。Joe Next 本身不存在 `photo.html`，因此照片详情路由仍应由 PluginPhotos JAR 提供。
2. **标准主题覆盖模式**：使用未经裁剪的标准 ZIP，开启 `SPRING_THYMELEAF_CACHE=true`，验证 Joe Next 自己的四个覆盖模板与真实插件数据。

## 2. 页面覆盖模板与插件数据

标准包实例中以下页面均返回 HTTP 200，且内容断言与主题模板标记均通过：

| URL | 实际模板路径 | 验证内容 |
|---|---|---|
| `/links` | Joe Next `links.html` | PluginLinks 测试友链名称 |
| `/moments` | Joe Next `moments.html` | Moment 测试正文 |
| `/moments/joe-neo-ci-moment` | Joe Next `moment.html` | Moment 详情正文 |
| `/photos` | Joe Next `photos.html` | Photo 测试项名称 |
| `/photos/joe-neo-ci-photo` | PluginPhotos JAR 的详情模板 | Photo 详情名称；不虚构不存在的 `photo.html` |

Fallback 实例中，五个插件路由均实际使用 JAR 内置模板并成功解析 Joe Next 的 `layout.html` fragment；页面包含共享布局标记 `id="Joe"` 与 `joe_plugin_page`。

完整页面 smoke 中，首页、归档、分类、标签、分类详情、标签详情、作者详情、文章、普通单页、about/leaving/links/friends 自定义页面均成功渲染。预期不存在的 URL 返回 404，作为 404 模板负向测试。

## 3. PluginLinks 公共 RSS

使用版本固定的本地仓库 fixture RSS 文件，避免依赖不可控第三方订阅源。测试执行：

1. 创建带 RSS 跟踪配置的 Link，并配置 fixture feed URL。
2. 将 PluginLinks `rss.publicEnabled` 设置为 `true)，保存并回读核对。
3. 调用 PluginLinks 2.6.0 定义的 Console API 刷新 RSS。
4. 断言抓取至少一条内容。
5. 通过公开 RSS 查询 API 查到标题 `Joe Neo RSS Fixture Article`。
6. 访问 `page_friends.html` 对应页面，断言同一标题出现在实际 HTML 中。

上述步骤均通过。公开 API 的数据存在与朋友圈页面实际输出均已验证，不只是检查空页面 HTTP 200。

## 4. 真实主题设置变更

在临时 Halo 实例中将 `appearance.content_width` 从原配置改为 `1427`：

- Halo 主题 JSON config PUT 保存成功。
- 重新 GET 后与修改后的完整 JSON 对象深度相等。
- 文章页面实际 CSS 输出包含 `--content-max-width: 1427px`。
- 测试结束前写回原始主题配置，重新读取并深度比较，确认完全恢复。

因此本测试验证的是实际设置变更、持久化和前台样式生效，不只是原样 PUT/GET。

## 5. 搜索、收藏、点赞、评论

在标准主题包实例中运行真实浏览器交互：

- **搜索**：点击 Joe Next 导航搜索按钮，打开 PluginSearchWidget 弹窗，输入测试文章标题并找到对应结果。
- **收藏**：点击文章收藏按钮，检查 `aria-pressed=true` 和 `localStorage` `joe-next:bookmarks` 中新增项目；再次点击后检查取消收藏及本地记录移除。
- **点赞**：点击文章点赞按钮，确认 Halo `/apis/api.halo.run/v1alpha1/trackers/upvote` 请求返回成功状态，且按钮更新为已点赞。
- **评论**：在临时站点启用 Halo 全局评论并允许匿名评论；滚动到 Halo 评论扩展点，等待 PluginCommentWidget 3.6.0 的 IntersectionObserver 延迟挂载；填写访客昵称、测试邮箱和正文后提交。评论创建 API 返回成功，响应中包含测试评论正文。

评论设置仅用于临时 Halo 实例，测试后不会作用于生产环境。

## 6. 运行结果与保留项

成功基线运行 #53086053424：

- fallback 模式与标准包模式的路由验收均通过。
- 标准包 Thymeleaf 缓存开启后，插件覆盖模板、RSS、设置、搜索、收藏、点赞、评论均通过。
- 两种模式 `themeAssetFailures`、`sameOriginHttpFailures`、`pageErrors` 均为空。
- 404 负向测试会产生两条预期的 console 404 记录，它们只对应人为请求的不存在 URL。
- fallback 模式 `failedRequests` 为空。
- 标准模式曾记录一条 upvote endpoint 的 `net::ERR_ABORTED` 请求诊断；同一交互的成功响应和按钮状态断言均通过。该请求可能是测试页面关闭前的重复/取消请求，但尚不将其定性为纯噪声。

后续诊断提交增加了严格网络计数：一次点赞必须只有一个 POST、一个响应且无失败请求；并为 Halo 主题激活读回增加有限轮询。该诊断复跑需以对应 CI 结果为准，不覆盖成功基线运行的结论，也不能在诊断通过前宣称网络层完全无异常。

## 7. 当前结论

本报告验证的是 Joe Next 固定 commit 与 Halo 2.28.1 的隔离运行兼容性，不等于 Joe Neo 已接入或发布 Joe Next 源码。阶段 3 的运行时功能门槛已有成功基线；正式源码接入仍须完成许可证和第三方资源来源审计，并遵守 [源码许可证审计报告](./15-source-license-audit-and-integration-gate.md) 的接入门槛。
