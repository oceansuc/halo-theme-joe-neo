# Joe Neo 阶段 3：Halo 2.28.1 实际运行与插件 Fragment 验收

- 日期：2027-01-01
- 隔离分支：phase-3/parser-adapter-hardening
- Halo 镜像：halohub/halo:2.28.1
- 镜像 digest：sha256:394132be9231b0a12c44c91a3394b97016e8a449a50cb8af810f18ec1f0a7f36
- Joe Next 源码：acanyo/theme-joe-next
- 固定 commit：5bf5f47084e261b5de438d124fb7f7a82641dddd
- 主题包：theme-joe-next-1.0.5.zip（4,139,976 bytes）
- CI：[run 53082007323](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53082007323)
- Artifact：[halo-2.28.1-runtime-and-plugin-fragment](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53082007323/artifacts/18378810746)

## 1. 测试隔离

- 使用 GitHub Actions 临时 runner。
- 启动固定 digest 的 Halo 2.28.1 容器，使用一次性默认 H2 数据库。
- 使用临时管理员 joe-neo-ci 和测试站点。
- 关闭 Thymeleaf 模板缓存，以便观察本次安装模板的实际运行结果。
- 所有主题和插件安装、数据创建及浏览器请求均发生在该临时实例。
- 不连接用户生产站点，不使用真实站点数据、凭据或数据库。

本轮安装的是 Joe Next 主题测试包，不是 Joe Neo 正式主题包；本轮没有把 Joe Next 源码导入 Joe Neo。

## 2. 固定插件版本与 SHA-256

本轮插件来源于各官方 GitHub Release，并在 Halo 安装前完成 JAR SHA-256 校验。

| 插件 | 固定版本 | JAR | SHA-256 |
|---|---:|---|---|
| PluginLinks | 2.6.0 | plugin-links-2.6.0.jar | b7e7fabae0df37601d8e4181dd380b585994b3d370b3d142b68b6c90bec13d6d |
| PluginMoments | 1.20.1 | plugin-moments-1.20.1.jar | ac9d6412437d342cc048279361405c931efbeba6450e39088c8af4155ab791b2 |
| PluginPhotos | 2.2.1 | plugin-photos-2.2.1.jar | a4050392321f170903c7a7a43bf52f9241579eb217f79c142b33306ef3c1980c |

三个版本的 plugin manifest 均声明最低 Halo 版本为 2.28.0。Halo 实例成功安装三个插件，并由容器日志确认：
- PluginLinks 2.6.0：启动状态 STARTED。
- PluginMoments 1.20.1：启动状态 STARTED。
- PluginPhotos 2.2.1：启动状态 STARTED。

插件通过 Halo Console 的本地 JAR 安装 API 安装。安装后由 Console 状态 API 发起启动转换；脚本对状态写入过程中的 HTTP 409 乐观锁冲突执行有限次数重试，最终检查插件响应状态。该逻辑没有跳过插件启动，也没有将“已上传”误报为“已启用”。

## 3. 主题安装与设置

| 检查项 | 结果 |
|---|---|
| Halo 2.28.1 启动及初始设置 | PASS |
| 安装 Joe Next 1.0.5 测试主题包 | PASS |
| 激活 theme-joe-next | PASS |
| 读取主题设置定义 | PASS |
| 读取主题 JSON 配置 | PASS |
| 将当前 JSON 配置原样 PUT，再 GET 回读并深度比较 | PASS |

说明：本轮配置写回测试验证 Halo JSON-config 保存 API 可接受并持久化当前配置对象，随后读取的数据与原对象相同。它没有改动某个设置项，也没有验证设置值变化后的前台视觉效果；该项仍需后续单独执行。

## 4. 插件真实数据

使用 Halo Extension API 创建了以下临时测试资源：

- LinkGroup：joe-neo-ci-link-group
- Link：joe-neo-ci-link，显示名称 Joe Neo CI Link
- Moment：joe-neo-ci-moment，公开、审核通过，正文包含 “Joe Neo moment detail runtime fragment fixture.”
- PhotoGroup：joe-neo-ci-photo-group
- Photo：joe-neo-ci-photo，显示名称 Joe Neo CI Photo

测试文章另关联了真实分类 joe-neo-ci-category 和标签 joe-neo-ci-tag。所有资源都只存在于本次临时 Halo 数据库。

## 5. 第三方插件 Runtime Fragment 验证方式

本项要实际验证 Halo Thymeleaf 是否能从第三方插件页面模板解析主题的 layout.html fragment，而不只是检查两个模板文件里有没有字符串。

因此 CI 在完整 Joe Next 构建包之外，临时制作了一个**仅供测试的主题 ZIP 变体**：
- 保留 Joe Next 的 templates/layout.html。
- 仅删除主题包内与插件默认路由模板同名的 links.html、moments.html、moment.html、photos.html、photo.html。
- 不修改原始 Joe Next checkout、不修改正式构建 ZIP，也不把这个临时 ZIP 当作发布产物。

这样访问 /links、/moments、/moments/{name}、/photos、/photos/{name} 时，Halo 会使用插件 JAR 随附的页面模板。这些插件模板在源码中声明了：

    th:replace="~{layout :: html(head = ~{::head}, content = ~{::content})}"

Playwright 对每个插件路由都执行了三类实际响应断言：
1. HTTP 状态符合预期。
2. 页面包含对应 Link、Moment 或 Photo 测试数据。
3. 输出 HTML 同时包含共享布局根节点 id="Joe" 和布局内容类 joe_plugin_page。

五条页面都通过上述断言，证明第三方 JAR 模板真实调用 layout.html fragment 后完成了服务端渲染。

## 6. 实际页面路由结果

最近 CI run 53082007323 的运行报告中，共有 19 个路由结果：

| 路由 | HTTP | 结果 |
|---|---:|---|
| 首页 / | 200 | PASS |
| 文章归档 /archives | 200 | PASS |
| 分类列表 /categories | 200 | PASS |
| 标签列表 /tags | 200 | PASS |
| PluginLinks /links | 200 | PASS，真实 Link 内容及 layout fragment |
| PluginMoments /moments | 200 | PASS，真实 Moment 内容及 layout fragment |
| PluginMoments /moments/joe-neo-ci-moment | 200 | PASS，详情内容及 layout fragment |
| PluginPhotos /photos | 200 | PASS，真实 Photo 内容及 layout fragment |
| PluginPhotos /photos/joe-neo-ci-photo | 200 | PASS，详情内容及 layout fragment |
| 分类详情 /categories/joe-neo-ci-category | 200 | PASS |
| 标签详情 /tags/joe-neo-ci-tag | 200 | PASS |
| 作者详情 /authors/joe-neo-ci | 200 | PASS |
| 测试文章 | 200 | PASS |
| 测试独立页面 | 200 | PASS |
| 自定义关于页 page_about.html | 200 | PASS |
| 自定义留言页 page_leaving.html | 200 | PASS |
| 自定义友链页 page_links.html | 200 | PASS，实际 Link 内容 |
| 自定义朋友圈页 page_friends.html | 200 | PASS，仅验证路由渲染 |
| 不存在路由 | 404 | PASS，使用主题 404 页面 |

其中插件详情页和列表页均通过真实数据文本断言以及 id="Joe"、joe_plugin_page 输出标记断言。自定义 page_friends.html 本轮仅确认页面路由正常；没有开启 PluginLinks 的公开 RSS 订阅，也没有验证其展示真实 RSS feed 条目。

## 7. 浏览器和资源检查

运行报告结果：

| 检查项 | 数量 | 结果 |
|---|---:|---|
| 主题静态资源 HTTP 失败 | 0 | PASS |
| 非预期同源 HTTP 失败 | 0 | PASS |
| 同源请求失败 | 0 | PASS |
| JavaScript pageerror | 0 | PASS |
| Console 404 | 2 | 已定位为预期测试请求 |

两条 Console 404 均来自脚本主动访问不存在路由：

/__joe_neo_halo_2_28_1_missing_route__

没有发现第三方模板 fragment 解析失败、Thymeleaf/SpringEL 页面错误或 HTTP 500。测试结束时 Halo 日志记录了若干资源协调乐观锁重试警告及浏览器导航期间模板处理被中断的 warning；这些未导致页面状态失败，但仍保留在 artifact 的 Halo 日志中供追溯，不将其描述为“日志零警告”。

## 8. 当前验收结论

**Halo 2.28.1 隔离实际安装与运行验收通过；PluginLinks、PluginMoments、PluginPhotos 三个固定版本成功安装并启动；18 个页面路由返回 200，1 个预期不存在路由返回 404；五个插件路由使用插件 JAR 自带模板，并实际调用 Joe Next 的 layout.html fragment 成功渲染。**

本结论仅适用于本轮固定 Joe Next commit、主题测试包和 Halo 2.28.1 临时容器。它证明了当前主题布局 fragment 与这三个插件发布版本间的这条运行契约。

## 9. 尚未验收的项目

1. Joe Next 自身 links.html、moments.html、moment.html、photos.html、photo.html 五个主题覆盖模板在插件启用并存在真实数据时的行为。本轮为了使用 JAR 自带模板进行 fragment 验证，临时测试包移除了这五个同名覆盖模板。
2. PluginLinks 的朋友圈 RSS 动态真实条目展示；需单独开启插件的公开 RSS 订阅设置并创建可被抓取的 feed。
3. 装备管理插件及 /equipments 页面：尚未确认可校验的固定 JAR 发布资产。
4. 主题设置变更某个具体值后的持久化和前台表现；本轮只是对当前 JSON 配置执行原样写回回读。
5. Halo 原生评论提交、搜索、点赞、收藏等交互端到端回归。
6. Thymeleaf 缓存开启时的生产式回归。
7. Joe Neo 正式源码迁移、独立安装包和发布验证。

上述未执行项目不标记为 PASS。

## 10. 下一项执行顺序

阶段 3 的构建和 Halo 基础运行/插件 fragment 验收已达到本轮门禁。接下来仍先在隔离分支中：
1. 恢复标准 Joe Next 测试包（不删除五个主题覆盖模板），增加另一轮 PluginLinks/Moments/Photos 真实数据页面渲染，验证主题自带覆盖模板分支。
2. 为 PluginLinks 设置测试用公开 RSS feed，验证 page_friends.html 的真实 feed 条目分支；若 RSS 外部抓取受限，应记录为环境阻塞。
3. 单独验证主题设置具体字段修改、保存、页面表现和恢复原值。
4. 再补 Halo 评论和搜索等必要交互。
5. 所有运行时门禁完成后，才制定 Joe Neo 的正式源码接入计划。

继续保持当前隔离分支，不修改 main，不导入 Joe Next 正式源码，不删除旧构建链。
