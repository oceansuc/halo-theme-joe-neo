# Joe Neo v1.0.0 阶段 2 架构修订：Astro 原生构建路径

- 文档状态：**阶段 2 构建架构修订已获用户批准**
- 批准日期：2027-01-01
- 适用分支：`phase-3/template-roundtrip`
- 修订依据：
  - [阶段 3 Parser 兼容适配与最小 Vite fixture 验证](./11-phase-3-parser-compatibility-and-vite-fixture.md)
  - [阶段 3 Joe Next 全量 Astro 构建验证](./12-joe-next-astro-full-build-validation.md)
  - [阶段 3 Halo 2.28.1 实际安装与页面渲染验证](./13-halo-2.28.1-integration-validation.md)
- 原始架构文件：[09-phase-2-architecture-design.md](./09-phase-2-architecture-design.md)

## 1. 修订目的与范围

本修订只调整阶段 2 已批准架构中的**前端构建入口和模板集成方式**，不推翻其余已批准约束。

原阶段 2 设计将 Vite 与官方 `@halo-dev/vite-plugin-halo-theme` 作为首选组合。阶段 3 实际验证发现，Joe Next 主源码使用 Astro 页面入口和 Astro integrations；不能将官方 Halo Vite 插件直接叠加到 Astro 配置中。因此必须在 Joe Neo 正式源码迁移前修订构建方案。

本文件作为原架构设计的补充决策记录。原文件保留，不回写、不删除，以保留最初评审结论和决策变化的审计轨迹。

## 2. 已验证的技术事实

### 2.1 Joe Next 的完整构建链

固定 Joe Next commit：

`5bf5f47084e261b5de438d124fb7f7a82641dddd`

该 commit 的完整 CI 验证成功，使用：

- Node.js 22.23.4
- pnpm 10.26.0
- Astro 7.4.2
- Joe Next 自身的 Astro integrations
- `astro build`、`pnpm build:ui` 和 `theme-package`

验证结果包括：

- 20/20 Astro 页面入口生成对应 HTML 模板。
- 20 个模板完成 Thymeleaf tags 和 module-preload 后处理。
- `public/` 的 118 个文件全部原样复制，字节和 SHA-256 一致。
- 生成 189 个构建资源，其中 JavaScript 60 个、CSS 18 个。
- 主题资源路径检查没有缺失引用。
- 成功打包 `theme-joe-next-1.0.5.zip`，大小 4,139,976 bytes。
- `pnpm check`、`pnpm test`、`pnpm build`、`pnpm qa:size` 全部成功。

### 2.2 官方 Halo Vite 插件不能直接作为 Astro 插件叠加

检查的官方插件版本为 `@halo-dev/vite-plugin-halo-theme@1.0.3`。

其配置钩子会固定设置 Vite 的 `root`、`outDir`、`publicDir`、`base` 和 HTML Rollup entries，并扫描 HTML 文件。Joe Next 的页面入口是 `.astro` 文件，Astro 自己负责页面构建和集成处理。

直接把该插件配置钩子叠加到 Astro 的 Vite 配置中，存在覆盖 Astro 构建设置的风险；该插件的 HTML 扫描入口也不能代替 Astro 页面入口。因此，**不将该插件作为 Joe Neo Astro 构建的主构建插件，不强行组合两套构建入口**。

这是根据固定版本插件源码和 Joe Next 工程结构作出的架构兼容性判断，不应误写成“已完成将插件加入 Astro 后的实测失败”。本项目没有进行这种强行叠加。

### 2.3 官方插件 parser 的独立测试成果保留

以下成果仍然有效，但它们属于独立的 Vite 插件兼容性试验，不构成 Astro 构建链的一部分：

- 官方插件 v1.0.3 的隔离 parser 兼容补丁。
- parser 独立测试 7/7 通过。
- 60 个 HTML 文件字节级 round-trip 完全一致。
- 最小 Vite MPA、Thymeleaf fragment、public assets 和资源路径 fixture 5/5 通过。

保留这些脚本、报告和 CI 试验，不将其作为 Joe Neo 主工程必须运行的 Astro integration，也不因此在 Joe Neo 根工程加入官方插件依赖。

## 3. 修订后的正式架构决策

| 层次 | 修订后的决策 | 约束 |
|---|---|---|
| 主构建系统 | Astro 原生构建链 | 以 Joe Next 已验证构建架构为技术基线 |
| 页面入口 | Astro 页面入口 | 不把 `.astro` 转换为官方插件 HTML entries |
| Halo 模板适配 | Astro integrations | 逐项审查其处理范围和输出；不能静默改写 Halo 运行时语义 |
| 官方 Halo Vite 插件 | 不作为 Astro 主构建入口 | 不将其 config 钩子直接叠加到 Astro |
| Thymeleaf | 继续由 Halo 在服务端运行 | 保留 `th:*`、`[[...]]`、`[(...)]`、`@{...}`、`#{...}` 等运行时表达式 |
| Runtime fragments | 作为独立模板文件输出 | 保留 `th:fragment`、`th:replace` 和原有运行时调用关系 |
| 构建期 include/slot | 第一轮不引入 | 不在第一轮改变模板组合机制 |
| 静态资源 | Astro/Vite 资源构建 + public 原样复制 | 保留必要资源原样分发；对源文件与输出执行清单和哈希检查 |
| CSS/JS | 源码作为维护入口，由构建生成产物 | 保留页面级加载与现有依赖顺序，按模块渐进迁移 |
| 主题打包 | Halo theme package CLI | 对 ZIP 内容、主题元数据和资源引用执行检查 |
| CI | 构建、测试、打包并上传 artifact | 不将生成的 min 文件或 templates 回推源码分支 |

## 4. Astro integrations 的使用边界

Joe Next 已验证的 integrations 是主路径的技术依据，但“构建成功”不等于所有 integration 都已完成 Joe Neo 适配审查。正式迁移时仍须：

1. 固定依赖版本和 lockfile，记录 integration 的源码来源与版本。
2. 明确每个 integration 的输入文件、处理阶段、输出文件及变更规则。
3. 验证 Thymeleaf 属性、表达式、注释、fragment 声明和调用在构建后得到保留。
4. 不把 Halo runtime fragment 转换成 Astro/构建期 include。
5. 对 HTML 输出建立稳定 fixture 和快照比较；任何有意转换都必须有明确白名单。
6. 对资源 URL 验证 Halo 本地路径和主题外部静态资源前缀，不将运行时配置提前固化成构建期绝对 URL。
7. 每次 integration 或 Astro 版本升级都重新运行构建与 Halo 运行时验证。

如果某个 integration 无法在不破坏 Halo 运行时契约的前提下工作，应缩小或替换该 integration 的职责，不修改 Halo 模板语义迎合构建器。

## 5. 继续保留的既有架构约束

以下决策不因本次修订而变化：

- 保留 Halo Thymeleaf 服务端渲染，不改为 SPA。
- 首轮保留现有 Thymeleaf fragment 调用机制，不使用构建期 include/slot 替代。
- Halo 运行时 fragment 必须作为独立模板输出。
- 不在构建迁移时改变页面布局、样式和功能行为。
- 保留页面级 JS/CSS 加载、旧全局变量兼容契约及模块依赖顺序。
- LESS/JS 源文件作为维护入口，压缩产物由构建生成。
- CI 不向源码分支回推 min 文件或其他生成产物。
- Halo 原生评论继续保留，不重新引入 Waline。
- 第三方静态资源未经许可证、使用情况和体积审计不得无证据删除。
- Joe Neo 使用独立主题标识和全新设置，不迁移旧 Joe6 设置数据。
- 先完成测试和 CI 工程门禁，再开始正式功能开发。
- 不删除旧构建链，直到 Astro 路径完成 Joe Neo 自身迁移、Halo 集成和回归验收。

## 6. 阶段 3 已验证范围与未完成范围

### 已验证

- Joe Next 固定 commit 的 Astro 检查、测试、构建和主题打包。
- 20 个模板入口输出、Thymeleaf 后处理和 118 个 public 文件字节级复制。
- Halo 2.28.1 隔离安装并激活 Joe Next 主题包。
- Halo 首页、文章、归档、分类列表、标签列表、分类详情、标签详情、作者详情、默认独立页面、4 个自定义页面模板和 404 路由的 smoke test。
- CI run 53075377670：主题资源 HTTP 失败、非预期同源 HTTP 失败、同源请求失败和 Playwright pageerror 均为 0。
- 两条浏览器 Console 404 已定位为测试脚本主动访问不存在路由所产生的预期消息。

### 尚未验收

- PluginLinks、PluginMoments、PluginPhotos 安装启用后的插件页面与真实数据分支。
- PluginLinks 可用时的 `page_links.html` / `page_friends.html` Finder 实际数据分支；朋友圈公开 RSS 订阅需要显式开启。
- PluginMoments 的 `moment.html`、PluginPhotos 的 `photo.html` 对 `layout.html` fragment 的运行时调用。
- 装备管理插件安装及 `/equipments` 页面；尚需确定可校验的固定 JAR 下载来源。
- 两条 Console 404 已确认是预期 not-found 路由消息，不再作为未知错误。
- 主题设置修改、保存及前台行为。
- 评论提交、搜索、点赞、收藏等完整交互。
- Halo Thymeleaf 缓存开启时的生产式回归。
- Joe Neo 自己的主题源码迁移和打包；目前成功安装的是 Joe Next 测试包，并非 Joe Neo 正式主题。

任何尚未执行的测试不得标记为 PASS。

## 7. 后续执行顺序

1. 先保留当前隔离分支，完成本修订文档和项目状态索引。
2. 分类、标签和作者详情路由已完成真实数据测试；保留 Console 404 追踪，继续扩展 Halo 测试报告。
3. 按已核实的官方发布版本固定 PluginLinks 2.6.0、PluginMoments 1.20.1 和 PluginPhotos 2.2.1 的 JAR 及 SHA-256，先在 CI 下载并校验，再通过 Halo Console 插件安装 API 安装到临时实例。
4. 创建 Link、Moment、Photo 测试资源，覆盖插件路由和 Finder 数据分支；重点访问没有被主题同名模板覆盖的 `/moments/{name}` 与 `/photos/{name}`，验证插件自带模板实际调用 `layout.html` fragment。
5. 补充主题设置保存、评论、搜索、点赞和收藏交互测试；无法在无外部账户或额外服务条件下验证的项目单独列明阻塞因素。
6. 扩展报告记录测试输入、插件版本、路由、HTTP 状态、浏览器错误、截图和 Halo 容器日志。
7. 阶段 3 的运行时验收完成后，才制定 Joe Neo 正式源码导入计划。

## 8. 分支与变更边界

本修订批准和当前阶段 3 工作均受以下边界约束：

- 只在 `phase-3/template-roundtrip` 隔离分支继续。
- 不修改 `main`。
- 不向 Joe Neo 仓库导入 Joe Next 正式主题源码。
- 不修改 Joe Next 上游仓库。
- 不提前删除旧构建链。
- 不把阶段 3 测试包视为 Joe Neo 正式发布包。
- 只有在逐项验证和审查后，才可将阶段 3 成果纳入正式实现。

## 9. 最终修订结论

**阶段 2 构建架构修订为 Astro 原生构建链 + 经审查的 Astro integrations。官方 Halo Vite 插件不作为 Astro 主构建入口；其 parser 补丁、round-trip 和最小 Vite fixture 成果独立保留。**

本决策确定技术路线，不代表 Joe Neo 正式源码已经迁移完成，也不代表 Halo 所有页面、插件和交互均已验收通过。
