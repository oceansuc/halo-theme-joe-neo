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

当前处于**阶段 3 工程基础设施与构建兼容性验证**。2027-01-01 已完成官方 Halo Vite 插件 parser 适配器固化和最小 Vite fixture 验证；这不代表 Joe Next 完整主题生产构建或 Halo 2.28.1 运行时验收完成。

### 已完成的隔离验证

固定官方插件：`@halo-dev/vite-plugin-halo-theme@1.0.3`，commit `9afd98119c2058a3e27b9162093b34cb5e9d24b7`。

- parser/generator 适配器已有独立 lock 文件，固定包版本、commit 和源文件指纹。
- 适配器具备源文件校验、重复执行保护、`--check` 只读检查、部分补丁拒绝和错误版本拒绝。
- parser 边界测试 12/12 通过。
- Joe6 辅助语料 60 个 HTML 文件 round-trip 60/60 字节级一致。
- 官方插件依照 lockfile 安装依赖并通过自身构建。
- 最小 Vite fixture 验证 MPA 两个页面入口、一个 Thymeleaf fragment 独立输出、Thymeleaf 调用关系、public/assets 复制、CSS/JS bundle 和 Halo 资源路径，5/5 通过。
- 证据报告：[阶段 3 Parser 适配器固化与最小 Vite fixture 验证](./11-phase-3-parser-adapter-hardening.md)。

### 阶段 3 任务状态

| 顺序 | 任务 | 当前状态 | 证据边界 |
|---|---|---|---|
| 1 | 将 parser 修复整理为正式、可维护的插件适配方案 | 已完成 | 固定版本、指纹、幂等和负向测试通过 |
| 2 | 建立隔离的最小 Vite + Halo 插件环境 | 已完成 | 仅是最小 fixture，不是完整主题 |
| 3 | 验证 MPA 页面入口和 templates 输出 | 最小 fixture 通过 | 尚未证明 Joe Next 全部页面模板输出 |
| 4 | 验证 Thymeleaf fragment 独立输出 | 最小 fixture 通过 | 尚未逐一验证 Joe Next 主源码的全部 fragment |
| 5 | 验证 public/assets、资源路径和产物完整性 | 最小 fixture 通过 | 尚未对 Joe Next 完整资源树执行门禁 |
| 6 | 完整生产构建和可重复构建检查 | 待完成 | 必须以 Joe Next 固定源码 commit 为主基线 |
| 7 | Halo 2.28.1 实际安装、启用和页面渲染 | 待完成 | 不得以静态或最小 fixture 代替 |
| 8 | 确定 Joe Next 正式源码接入和后续迁移 | 阻断中 | 必须等完整构建与 Halo 运行验收通过 |

### 下一项执行要求

下一项进入**Joe Next 主源码的完整生产构建与可重复构建验证**。Joe Next 当前使用 Astro 和 Astro integrations，不能将 Astro 工程简单等同于纯 Vite MPA，也不能未经验证把官方 Halo Vite 插件的 config hook 直接叠加到 Astro 配置。

后续构建验证必须：

1. 固定 Joe Next 的仓库 commit、Node.js、pnpm、Astro 和 lockfile。
2. 在干净环境运行其检查、测试、完整生产构建和主题打包。
3. 对全部 Astro 页面入口、生成的 Halo templates、Thymeleaf 运行时 fragment 和 public 资源建立完整清单。
4. 对构建输出执行资源引用、路径、缺失文件、fragment 独立输出和 SHA-256 检查。
5. 执行至少两次干净构建，并比较模板、资源清单和哈希，确认构建可重复。
6. 对生成的 Halo 模板额外运行本文件定义的独立 parser round-trip 检查；这只用于模板保真验证，不等于将官方插件直接接入 Astro。
7. 若需要复用官方插件 parser，只复用经过固定版本和指纹校验的 parser 适配层，不加载或叠加会接管 Astro root/entries/outDir 的插件配置钩子。
8. 完整构建门禁通过后，再进行 Halo 2.28.1 安装、启用、主题设置和真实页面渲染验收。

在完整生产构建和 Halo 实际运行验收通过前，不导入 Joe Next 正式主题源码、不修改 main、不移除旧构建链、不开始功能重写，也不将最小 fixture 结果描述为完整构建通过。

## 8. 许可证与来源审查

在正式继承 Joe Next 或 Joe6 的代码前，分别核实两个仓库在选定 commit 上的 LICENSE、版权声明、第三方依赖许可证和再分发条件。记录具体仓库、commit、文件来源及修改情况。

在许可证核查完成前，不对继承代码的商用、再发布或许可证兼容性作未经证实的结论。

## 9. 对既有文档的效力

本决策记录正式修订此前文档中以下过时表述：

- “Joe Neo 基于 Joe6 主题代码发展”——修订为 Joe Next 为主要源码基础、Joe6 为辅助参考。
- “保证既有 Joe3 文章内容组件兼容性”——修订为不继承旧组件兼容层，保留 Halo 原生内容渲染；Pages 另行审计。
- 以 Joe6 作为唯一源码仓库、唯一基线或直接迁移对象的描述——不再适用。
- 将 Joe Next 的 Astro/Vite 工程直接视为已完成 Halo 官方 Vite 插件适配的描述——不成立，必须按本文件重新验证。

此前文档中关于先审计后开发、保持 Halo Thymeleaf 运行时能力、先验证再切换构建链、构建产物检查、Halo 2.28.1 实际验收等要求继续有效；与本决策冲突的部分以本文件为准。
