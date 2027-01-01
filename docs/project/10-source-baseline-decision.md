# Joe Neo 源码基础选择与继承策略

- 决策日期：2027-01-01
- 适用项目：Joe Neo v1.0.0
- 决策状态：已确认
- 本文件优先级：高于此前项目文档中与本决策冲突的源码基础、兼容性和迁移描述

## 1. 正式决策

Joe Neo 采用 **Joe Next 为主，Joe6 为辅** 的双源码参考策略。

| 角色 | 仓库 | 用途 |
|---|---|---|
| 主要源码基础 | [acanyo/theme-joe-next](https://github.com/acanyo/theme-joe-next) | Joe Neo 的主要技术与源码继承基础；优先评估其目录组织、模板、前端实现、构建体系和功能实现 |
| 辅助参考源码 | [oceansuc/oceansuc-halo-theme-joe6](https://github.com/oceansuc/oceansuc-halo-theme-joe6) | 仅用于参考 Joe6 已有视觉设计、交互细节、功能实现、Halo 适配经验及可复用思路；不再作为 Joe Neo 的主开发基线 |

Joe Neo 是独立主题产品。该决策不代表将 Joe Next 原样改名发布，也不代表把 Joe6 与 Joe Next 两套源码直接合并。所有继承内容必须经过源码审计、许可证核查、Halo 兼容性验证和 Joe Neo 架构适配。

## 2. Joe Next 的主要继承范围

Joe Next 作为主要源码基础，优先审查和评估：

1. 项目目录结构与工程组织。
2. 页面模板和 Halo Thymeleaf 集成方式。
3. Astro、Vite、TypeScript 及现有构建脚本。
4. 页面布局、组件组织和前端交互。
5. CSS 体系、资源管理和页面级加载方式。
6. 搜索、评论、标签、友链及扩展页面等功能实现。
7. 主题配置、Halo 插件依赖和运行时接口。
8. CI/CD、测试、打包和发布方式。

以上均为审计范围，不应仅凭上游 README 或功能介绍认定已经满足 Joe Neo 的要求。每项能力需以实际源码、依赖和测试结果为准。

## 3. Joe6 的辅助参考范围

Joe6 不作为主要开发基线，仅在确有必要时用于：

- 对照 Joe 系列既有视觉设计和交互表现。
- 查找 Joe Next 中缺失或实现不同的功能方案。
- 参考 Halo 主题模板、设置项和运行时行为的适配经验。
- 对比 CSS、JavaScript 和静态资源的实现。
- 为 Joe Neo 重新设计功能提供参考。

不得为了保留 Joe6 代码而反向改变 Joe Neo 已确定的独立架构。引用 Joe6 代码前必须检查代码来源、许可证、版权声明和具体依赖；不因其属于用户维护的仓库而跳过来源与许可记录。

## 4. 独立产品边界

Joe Neo 必须拥有独立的 GitHub 仓库和分支管理、主题名称与标识、设置 ID、ConfigMap 标识、版本号和发布记录、构建测试与 CI/CD、安装包、项目文档和开发规范。

不迁移旧 Joe6 主题配置，不以 Joe6 历史版本号作为 Joe Neo 版本号。不得把上游仓库的品牌、演示信息或发布标识未经审查地带入 Joe Neo。

## 5. 文章内容与旧组件兼容决策

根据现有 Halo 博客 16 篇文章的编辑态正文及发布快照审计结果，未发现 Joe3/Joe6 旧正文组件标识或旧主题专用资源依赖。因此：

1. Joe Neo 不继承 Joe3/Joe6 旧正文组件兼容层。
2. 不迁移旧组件注册、解析、渲染和专用样式逻辑。
3. 不保留旧组件专用 JS、CSS、短代码或资源路径兼容。
4. 不迁移旧主题设置。
5. 保留 Halo 原生 HTML、图片、表格、代码块等内容渲染能力。
6. PDF、MP3、提示框、卡片等能力如有需要，由 Joe Neo 以自己的新组件体系重新设计和实现。
7. 不修改现有文章数据。

上述文章审计不覆盖 Halo Pages。涉及独立页面内容时，必须单独检查，不得将文章审计结论扩大到 Pages。

## 6. 技术路线需要重新核定

Joe Next 当前技术体系包含 Astro 和 Vite。不能把 Astro 项目简单等同于纯 Vite + Halo 官方插件项目，也不能未经验证将 Halo 官方 Vite 插件直接套用到 Joe Next 的现有工程。

技术路线按以下原则处理：

- Joe Next 的 Astro/Vite 结构先作为主要源码基础进行审计。
- 对 Halo 官方 Vite 插件进行独立、最小化的适配验证。
- parser 无损验证通过，仅说明模板解析环节达到当前测试要求，不等于完整 Vite 构建成功。
- 在 MPA 入口、templates 输出、Thymeleaf fragment 独立输出、public/assets 复制、资源路径和构建产物完整性全部通过前，不认定构建方案验收通过。
- 在 Halo 2.28.1 实际安装和页面渲染测试通过前，不认定运行时兼容性验收通过。
- 不得为了迁就 parser 或构建工具而擅自改写 Halo Thymeleaf 运行时语义。

## 7. 当前阶段与执行顺序

当前处于**阶段 3 工程基础设施与构建兼容性验证**。截至 2027-01-01，官方 Halo Vite 插件 parser adapter V2、最小 Vite fixture、Joe Next 固定源码 commit 的完整 Astro 生产构建/可重复构建，以及 Halo 2.28.1 临时实例的核心路由与三个官方插件运行时 fragment 验收均已通过。

### 已完成的隔离验证

固定官方插件：`@halo-dev/vite-plugin-halo-theme@1.0.3`，commit `9afd98119c2058a3e27b9162093b34cb5e9d24b7`。

- parser/generator 适配器 lock 固定包版本、commit 和源文件指纹。
- adapter V2 增加 HTML5 void elements、title/textarea RCDATA、legacy raw-text、Thymeleaf 注释、XML processing instruction 和 EOF children 保留。
- 适配器具备源文件校验、重复执行保护、`--check` 只读检查、部分补丁拒绝和错误版本拒绝。
- parser 边界测试 15/15 通过。
- Joe6 辅助语料 60 个 HTML 文件 round-trip 60/60 字节级一致。
- 官方插件依照 lockfile 安装依赖并通过自身构建。
- 最小 Vite fixture 验证 MPA 页面入口、独立 fragment 输出、Thymeleaf 调用关系、public/assets 复制、CSS/JS bundle 和 Halo 资源路径，5/5 通过。
- Joe Next 固定 commit `5bf5f47084e261b5de438d124fb7f7a82641dddd` 的 Astro 检查、测试、完整生产构建和主题打包通过。
- Joe Next 20/20 页面输出、20/20 parser round-trip、118/118 public 资源字节级复制、189 个构建资源和 Halo 主题资源路径检查通过。
- 两次干净构建的 templates 文件及 ZIP 解包后完整文件清单 SHA-256 完全一致。
- Halo 2.28.1 真实安装并启用 Joe Next 1.0.5 测试主题，主题 JSON 配置保存 API 原样写回/回读相等。
- PluginLinks 2.6.0、PluginMoments 1.20.1、PluginPhotos 2.2.1 的 JAR SHA-256 校验、安装及 STARTED 状态通过。
- 创建真实 Link、Moment、Photo 扩展数据，三个插件的五个页面路由均返回 200，页面内容断言通过。
- 通过临时测试包移除五个主题同名覆盖模板，验证插件 JAR 自带模板真实调用 Joe Next layout.html fragment；五个页面均输出 id=Joe 和 joe_plugin_page 标记。
- 核心页面、分类/标签/作者详情、自定义页面和 404 路由通过；主题资源失败、非预期同源 HTTP 失败、同源请求失败和 JavaScript pageerror 均为 0。
- 证据报告：
  - [阶段 3 Parser 适配器固化与最小 Vite fixture 验证](./11-phase-3-parser-adapter-hardening.md)
  - [阶段 3 Joe Next 全量 Astro 生产构建与可重复构建验证](./12-joe-next-astro-full-build-validation.md)
  - [阶段 3 Halo 2.28.1 实际运行与插件 Fragment 验收](./13-halo-2.28.1-runtime-and-plugin-fragment-validation.md)

### 阶段 3 任务状态

| 顺序 | 任务 | 当前状态 | 证据边界 |
|---|---|---|---|
| 1 | 将 parser 修复整理为正式、可维护的插件适配方案 | 已完成 | 固定版本、指纹、幂等和负向测试通过 |
| 2 | 建立隔离的最小 Vite + Halo 插件环境 | 已完成 | 仅验证官方插件的最小 fixture；不把插件 config hook 叠加到 Astro |
| 3 | 验证 MPA 页面入口和 templates 输出 | 已完成 | Joe Next 固定 commit 20/20 页面模板输出 |
| 4 | 验证 Thymeleaf fragment 独立输出 | 已完成 | layout.html fragment 保留；最小 fixture fragment 独立输出 |
| 5 | 验证 public/assets、资源路径和产物完整性 | 已完成 | public 118/118 byte-identical；资源路径零缺失；包结构通过 |
| 6 | 完整生产构建和可重复构建检查 | 已完成 | 两次 clean Astro build；模板与包解压内容 SHA-256 清单一致；Joe Next 模板 parser round-trip 20/20 |
| 7 | Halo 2.28.1 实际安装、启用、核心路由和插件 JAR fallback fragment | 已完成 | 临时 H2 实例；PluginLinks/Moments/Photos 固定版本启用；五个 JAR 自带模板 fragment 页面真实渲染 |
| 8 | Joe Next 自身插件覆盖模板、公开 RSS 朋友圈、设置修改效果及用户交互回归 | 已完成（有诊断项） | 标准未裁剪主题包四个真实覆盖模板、RSS、设置前台效果、搜索、收藏、点赞、匿名评论和 Thymeleaf 缓存均有成功基线；点赞仅观察到一条 POST 和一个 HTTP 200，但浏览器对同一请求另发出取消事件，根因保留诊断 |
| 9 | 确定 Joe Next 正式源码接入和后续迁移 | 阻断中 | Joe Next/ Joe3 根 LICENSE 为 CC BY-NC-SA 4.0；第三方资源许可和预期发布用途尚未闭环 |

### 阶段 3 运行时回归结果

标准包使用未裁剪的 Joe Next 1.0.5 ZIP，Halo Thymeleaf 缓存开启。四个真实主题覆盖模板分别为 `links.html`、`moments.html`、`moment.html` 和 `photos.html`；Joe Next 没有 `photo.html`，照片详情按预期使用 PluginPhotos JAR 模板。四个覆盖模板和插件详情页均以真实测试数据通过 HTTP 200、内容及模板标记断言。Fallback 测试另行移除四个覆盖模板，验证 JAR 自带模板调用 `layout.html` fragment。

PluginLinks RSS 测试通过 fixture feed 验证启用配置、抓取、公开查询和朋友圈页面真实输出。主题 `appearance.content_width` 从原值改为 1427，保存回读成功，文章 CSS 实际生效，随后精确恢复原 JSON。真实浏览器测试通过搜索结果检索、收藏添加/移除、Halo 点赞及匿名评论提交。

业务验收成功基线：[Halo 2.28.1 两模式回归 #53086053424](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53086053424)；包含完整点赞网络诊断的复跑：[运行 #53087621978](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53087621978)，证据包见 [运行产物](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53087621978/artifacts/18381105874)。完整条件、路由及诊断范围记录于 [插件覆盖、RSS 与交互回归报告](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)。

标准包 upvote 诊断确认只有一条 POST，收到 HTTP 200，且按钮状态成功更新；Playwright 同时对同一 URL 和请求体记录一条 `requestfailed: net::ERR_ABORTED`。没有第二条独立 POST，故不标记为重复绑定；但取消事件根因仍未确定，保留在回归报告。

### 正式源码接入门禁

运行时技术回归已有成功基线；正式源码导入仍不执行。固定 Joe Next commit 的根 LICENSE 标识 CC BY-NC-SA 4.0，且资产/字体/图标/第三方资源来源尚未逐项清查。只有确认用途符合非商业限制、署名和 ShareAlike 要求，或取得覆盖预期用途的额外书面许可，并完成资产审计后，才制定受控源码接入计划。

在此之前不修改 main、不导入正式源码、不移除旧构建链。


## 8. 许可证与来源审查

在正式继承 Joe Next 或 Joe6 的代码前，分别核实两个仓库在选定 commit 上的 LICENSE、版权声明、第三方依赖许可证和再分发条件。记录具体仓库、commit、文件来源及修改情况。

在许可证核查完成前，不对继承代码的商用、再发布或许可证兼容性作未经证实的结论。

## 9. 对既有文档的效力

本决策记录正式修订此前文档中以下过时表述：

- “Joe Neo 基于 Joe6 主题代码发展”——修订为 Joe Next 为工程源码基础、Joe6 为权威视觉设计参考。
- “保证既有 Joe3 文章内容组件兼容性”——修订为不继承旧组件兼容层，保留 Halo 原生内容渲染；Pages 另行审计。
- 以 Joe6 作为唯一工程源码仓库或直接整体迁移对象的描述——不再适用；Joe6 视觉设计仍是产品验收基准。
- 将 Joe Next 的 Astro/Vite 工程直接视为已完成 Halo 官方 Vite 插件适配的描述——不成立，必须按本文件重新验证。

此前文档中关于先审计后开发、保持 Halo Thymeleaf 运行时能力、先验证再切换构建链、构建产物检查、Halo 2.28.1 实际验收等要求继续有效；与本决策冲突的部分以本文件为准。


## 10. Phase 5 视觉基准补充决策

用户明确要求 Joe Neo v1.0.0 保留 **Joe6 视觉设计**。该要求更新此前“Joe6 仅作辅助参考”的表述：

- Joe Next 继续承担工程源码和模块实现基础。
- Joe6 `feature/remove-waline` 固定基线（commit `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`）作为视觉设计、主题默认配色、字体、圆角、页面背景和成熟交互的权威参照。
- 不将 Joe6 与 Joe Next 两套源码合并；不整体覆盖 Joe Next 模板或 CSS。
- 视觉适配按全局 tokens、布局、页面模块的顺序逐项迁移；每批必须进行构建和视觉/交互回归。
- 不迁移 Joe6 配置，不恢复旧 Joe3/Joe6 自定义组件兼容层，不引入 Waline。
- Joe Neo 独立产品版本为 v1.0.0；历史 Joe6 版本号不继承。

Phase 5 首批已开始落实全局设计基础：浅色主题色 `#1A73E8`、暗色主题色 `#6D6969`、Joe6 字体栈、8/4/5px 圆角，以及 Joe6 20px 网格背景。后续页面样式不得偏离 Joe6 视觉基准而无记录。
