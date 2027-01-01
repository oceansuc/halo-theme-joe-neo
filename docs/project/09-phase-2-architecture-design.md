# Joe Neo v1.0.0 阶段 2：目标技术架构设计（已批准）

- 文档状态：**架构评审已批准**
- 批准日期：2027-01-01
- 批准记录：用户确认接受官方 Vite 插件首选（以模板无损验证为硬门槛）、保留 Halo Thymeleaf 运行时 fragment，以及构建生成 min CSS/JS 且 CI 不回推生成产物
- 编制日期：2027-01-01
- 项目基线：阶段 1 已验收；Joe Neo 仓库当前仅含项目文档
- 目标 Halo：2.28.1（项目既定首个正式兼容性验收版本）
- 方案性质：技术调研与设计；**不授权主题源码重构或阶段 3 实施**
- 评审通过前：不安装依赖、不改 package.json、不迁移模板、不改构建配置

## 0. 评审结论摘要

建议采用 **Vite + Halo 官方 `@halo-dev/vite-plugin-halo-theme` + `@halo-dev/theme-package-cli`**，保留 Halo Thymeleaf 服务端渲染和多页面结构，采用渐进迁移。

但不建议直接套用官方 Starter，也不建议把当前 `templates/` 目录整体搬进官方默认 `src/partials/`。Joe6 现有模板中大量文件是 Halo Thymeleaf 运行时通过 fragment 引用的文件；官方插件的 `src/partials/` 是构建期 include 片段，构建时不会作为独立 HTML 输出。两者语义不同。

官方插件源码还有一个关键行为：默认 `emptyOutDir: true`，构建会清空 `templates/`；插件会扫描 `src/` 中除 `src/partials/` 外的所有 HTML，并对 HTML 执行构建期模板解析。因此，只有在模板迁移边界和输出完整性验证通过后，才能启用正式构建，不能边迁移边让它覆盖现有模板目录。

**本稿建议：先用独立试验分支验证插件对 Joe6 原始模板的无损处理，再批准阶段 3。** 如果官方插件的 HTML 解析器不能无损保留现有 Thymeleaf/inline JavaScript，则保留 Vite，改用不对 Halo 模板做 AST 改写的受控集成方式；不为了使用插件而牺牲模板兼容性。

## 1. 设计依据与证据边界

### 1.1 官方技术依据

1. Halo 官方 Vite 指南推荐 `@halo-dev/vite-plugin-halo-theme`，其默认源码目录为 `src/`、静态复制目录为 `public/`、模板输出目录为 `templates/`，资源输出目录为 `templates/assets/`。
2. 插件从根目录 `theme.yaml` 读取 `metadata.name`，并据此设置资源 base 为 `/themes/{metadata.name}`。
3. 插件扫描 `src/` 中的 HTML 页面，跳过 `src/partials/`；支持构建期 `include/slot/props`。这些语法不是 Thymeleaf 语法。
4. Halo 静态资源由 `templates/assets/` 提供；模板推荐通过 Thymeleaf `@{/assets/...}` 引用，Halo 会生成带主题路径的最终 URL，并可按主题版本追加缓存参数。
5. Halo 主题包 CLI 根据 `theme.yaml` 中的 `metadata.name` 和 `spec.version` 生成 ZIP；默认打包模式优于未经核查的 `--all`。
6. 当前插件公开 package metadata 为 1.0.3，peer dependency 声明 Vite `^7.0.0 || ^8.0.0`，并明确声明与 Rolldown、Rollup 不兼容。项目现有构建基线为 Rolldown，因此迁移时应替换构建器，不应混合运行两套构建器。
7. Halo 官方文档指出，Vite 插件的 `templates/` 是构建产物，不能手动编辑；构建会清空并重新生成该目录。

### 1.2 本次源码核查的插件实现事实

核对的官方仓库文件：
- `package.json`
- `src/index.ts`
- `src/template-compiler/compiler.ts`
- `src/template-compiler/parser.ts`
- `src/template-compiler/generator.ts`

观察到：
- 插件当前不暴露用于调整 `src`、`templates`、`public`、`emptyOutDir` 的公开选项。
- 插件 config 固定设置 `root=src`、`outDir=templates`、`assetsDir=assets`、`emptyOutDir=true`。
- `transformIndexHtml` 会在 Vite HTML 处理前调用自带轻量 parser/compiler。
- parser 是自定义轻量 HTML parser，不是完整 HTML5 parser；其源码按标签结构解析文本，没有看到对 script/style raw-text 内容的专门跳过逻辑。
- generator 会重新序列化解析出的节点。虽然普通文本和注释按原文本输出，但不能据此推定所有复杂 HTML、Thymeleaf 表达式、inline JS 字符串都能字节级无损往返。
- `include` props 的 `{{name}}` 是字符串替换，不是 Thymeleaf 表达式求值。

因此，模板解析兼容性必须通过实际模板样本做 round-trip 比较和 Halo 渲染验证，不能仅凭“官方插件面向 Halo”就判定 Joe6 全部模板兼容。

## 2. 总体架构决策

| 层 | 建议方案 | 约束 |
|---|---|---|
| 服务端渲染 | Halo Thymeleaf | 不改成 SPA，不替换 Halo Finder/API |
| 页面模板 | 保留现有页面路由和 fragment 契约 | 按模板职责渐进迁移 |
| 构建 | Vite + 官方 Halo 插件（有条件采用） | 先完成模板无损试验 |
| 打包 | Halo Theme Package CLI | 默认白名单式打包，检查 ZIP |
| JavaScript | 原生 JS 为主，复杂新增模块可用 TS | 旧功能先适配，不一次性重写 |
| CSS | 保留 LESS 源码，Vite 处理 LESS | 先保持选择器和视觉不变 |
| 静态资源 | public 原样复制 + Vite 编译资源 | 资源路径由 Halo 模板运行时控制 |
| 测试 | Vitest + Playwright + Halo 真实环境 | 静态检查不能代替运行测试 |
| CI | GitHub Actions | 只构建和上传产物，不回推生成文件 |
| 包管理 | pnpm + lockfile | 锁定 Node/pnpm/Vite/插件版本 |

## 3. 目录结构和迁移边界

### 3.1 目标目录建议

```text
.
├── theme.yaml
├── settings.yaml
├── annotation-setting.yaml
├── package.json
├── pnpm-lock.yaml
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── index.html
│   ├── post.html
│   ├── page.html
│   ├── category.html
│   ├── categories.html
│   ├── tag.html
│   ├── tags.html
│   ├── archives.html
│   ├── author.html
│   ├── ...                 # 其余 Halo 路由/页面模板
│   ├── modules/            # Halo Thymeleaf 运行时 fragment，必须输出
│   ├── common/             # Halo Thymeleaf 运行时 fragment，必须输出
│   ├── macro/              # Halo Thymeleaf 运行时 fragment，必须输出
│   ├── partials/           # 仅放构建期 include 片段；不放 Halo 运行时引用文件
│   ├── js/
│   │   ├── entries/
│   │   ├── legacy/
│   │   ├── adapters/
│   │   └── modules/
│   └── styles/
│       ├── entries/
│       ├── legacy/
│       └── modules/
├── public/
│   └── assets/             # 暂不需经 Vite 转换的图片、字体、第三方库等
├── tests/
│   ├── unit/
│   ├── fixtures/
│   ├── template/
│   └── e2e/
├── scripts/
├── docs/
└── templates/              # Vite 构建生成；禁止手工编辑
```

这是逻辑目标结构，不代表阶段 3 一开始就搬迁全部文件。最终路径以逐文件映射表和试点构建结果为准。

### 3.2 必须保留在主题根目录的文件

- `theme.yaml`
- `settings.yaml`
- `annotation-setting.yaml`
- `package.json`、锁文件和构建配置
- Halo 规范要求位于主题根目录的其他元数据文件
- `README`、许可证、开发文档等仓库文档

这些不是 Vite 的页面入口，不应搬入 `src/`。

### 3.3 当前 templates 的迁移规则

- 所有 Halo 实际读取的页面模板迁入 `src/`，保留原相对目录和文件名，构建后仍输出到 `templates/` 对应位置。
- 当前通过 Thymeleaf `th:replace`、`th:insert`、fragment expression 等在服务器运行时引用的 `modules/`、`common/`、`macro/` 等文件，必须作为独立输出文件保留。建议放在 `src/modules/`、`src/common/`、`src/macro/`，不要放入插件会跳过的 `src/partials/`。
- `src/partials/` 只允许存放明确在 Vite 构建期展开的静态片段。第一轮迁移不引入新的 include/slot 语法，避免同时改变模板组合机制。
- 当前 `templates/assets/` 中的资源逐项分类：需要原样分发的放到 `public/assets/`；需要编译的 LESS/JS 源码迁入 `src/styles/`、`src/js/`；第三方库在许可证和引用审计前不删除。
- `templates/` 不保留人工维护内容。启用官方插件后，其 `emptyOutDir=true` 会清空输出目录，所有需要随包发布的模板和资源都必须有可追溯的源码来源。

### 3.4 模板迁移分组

| 分组 | 迁移策略 |
|---|---|
| 页面入口模板 | 迁入 `src/` 根或保留页面子目录 |
| Halo 运行时 fragment | 迁入 `src/` 对应子目录，确保被扫描并输出 |
| 构建期复用片段 | 仅在验证必要后放入 `src/partials/` |
| 主题配置 YAML | 保留根目录，不由 Vite 转换 |
| 图片、字体、第三方库 | 首轮放入 `public/assets/` 原样复制 |
| LESS/JS 源文件 | 逐个迁入 src，建立 entry 与依赖映射 |
| 生成的 min 文件 | 不再人工编辑；由构建流程生成 |
| docs、LICENSE、CI | 保留仓库管理，不进入主题模板输出 |

## 4. Thymeleaf 与 Vite 的边界

### 4.1 两阶段处理原则

- **构建阶段（Node/Vite）：** 只处理明确的构建资源、入口脚本、LESS/CSS、静态资源和经验证安全的构建期片段。
- **运行阶段（Halo/Thymeleaf）：** 保留所有 `th:*` 属性、`[[...]]`、`[(...)]`、`@{...}`、`#{...}`、`th:inline`、Halo 自定义命名空间标签、Finder 表达式和 fragment 调用。

不得把 Thymeleaf 语法当成 Vite 模板变量，也不得把 Halo 运行时 fragment 替换成未经验证的构建期 include。

### 4.2 必须建立的模板无损验证

对迁移前的全部 57 个 Halo 模板及其运行时 fragment 建立固定样本：
1. 记录源文件 SHA-256。
2. 使用插件的模板 parser/compiler 进行不含 include 改写的 round-trip。
3. 对比输入和输出，要求非目标转换区域无意外差异。
4. 特别检查 script/style 内容、HTML 注释、Thymeleaf inline JavaScript、`th:utext`、`th:replace`、`halo:comment`、未闭合/自闭合标签和带表达式的属性。
5. 生成后再在 Halo 2.28.1 中实际渲染页面，检查页面源码和控制台错误。

如果官方 parser 无法通过以上门禁，不在现有模板上启用它的模板编译步骤；阶段 2 评审时改选 Vite 自定义模板集成方案。不得靠修改 Thymeleaf 语法迎合轻量 parser。

### 4.3 模板复用策略

第一轮保留现有 Thymeleaf fragment 机制。待基础构建稳定后，如有重复模板确实需要构建期复用，再逐个评估 include/slot。任何转换必须有生成结果快照、页面渲染测试和独立回滚提交。

## 5. 资源 URL 与外部静态资源

### 5.1 Halo 默认路径

主题元数据采用已规划的新标识：
- `metadata.name: theme-joe-neo`
- Halo 默认资源根路径：`/themes/theme-joe-neo/`
- Vite 插件 base 按 metadata.name 生成。
- 构建输出资源位于 `templates/assets/`。

Halo 模板优先使用 `th:src="@{/assets/...}"`、`th:href="@{/assets/...}"` 生成资源 URL，避免在模板内硬编码旧主题名。

### 5.2 外部静态资源地址

官方插件的默认 base 是构建期固定的 `/themes/theme-joe-neo`，不能自动理解主题后台运行时配置的外部 CDN 前缀。因此：
- 不把所有资源链接都改成 Vite 自动注入的绝对路径。
- 页面模板应保留现有主题资源地址配置的运行时解析方式（变量名和拼接方式须从源代码逐项映射，不在本设计中猜测）。
- Vite 输出文件名采用可预测、稳定的相对路径；由 Thymeleaf 模板决定使用 Halo 本地资源 URL 还是用户配置的外部静态资源前缀。
- 图片、字体和未参与打包的第三方资源继续通过模板运行时资源前缀引用。
- 构建产物检查必须扫描旧路径 `/themes/theme-Joe6`、错误双斜杠和残留域名。

若试点证明 Vite 生成的资源注入会绕过现有外部资源前缀，则改为模板显式引用固定构建产物，不允许因此取消用户现有外部静态资源配置能力。

## 6. JavaScript 模块与旧全局变量兼容

### 6.1 兼容策略

现有脚本的核心依赖包括 jQuery、`window.Utils`、`window.commonContext`、`ThemeConfig`、Qmsg 和页面级脚本执行顺序。迁移初期保留这些契约，不批量重命名或改写。

建议建立三层：
1. **legacy：** 保留现有成熟 JS 文件，先只调整构建入口和加载方式。
2. **adapters：** 负责旧全局对象检测、初始化时机、幂等保护和第三方能力适配。
3. **modules：** 新增或后续重构的独立模块，优先使用 ES Module；复杂新逻辑可用 TypeScript。

### 6.2 入口策略

保留页面级 entry，不做单一全站 bundle。初步映射：
- common entry：utils → custom → common，严格保持依赖顺序。
- index entry：common 依赖完成后加载首页逻辑。
- post entry：文章目录、评论交互、代码块和媒体增强。
- archives/category/tag 等页面各自加载对应入口。
- photos、friends、journals、leaving 等特殊页面维持独立入口。
- effect、天气、音乐、3D 标签云等继续按设置和页面条件加载。

实际入口清单必须依据模板的真实 script 引用和 11 个主要 JS 文件建立，不以此表直接覆盖现有加载逻辑。

### 6.3 初始化规则

- 每个模块有明确初始化入口和幂等保护。
- 先确认 DOM、ThemeConfig 和 Halo 运行时组件已存在，再初始化。
- 事件监听应可追踪、可清理，避免重复绑定。
- 不使用全局 fetch monkey patch 作为功能扩展机制。
- 旧全局对象只在兼容层集中暴露；新模块不继续扩大隐式全局依赖。
- 对动态内容加载后的初始化建立显式调用，不依赖重复执行整个页面脚本。

## 7. CSS/LESS 架构和生成物

### 7.1 第一阶段保留原有 CSS 设计

- 保留 14 个主要 LESS 文件及页面职责划分。
- 保留 normalize、global、theme、responsive、index、post、photos、friends、archives、journals 等现有职责边界。
- 不借构建迁移改写选择器、布局、颜色和间距。
- 暗色默认值 `#6D6969` 保留。
- 不再将 Joe3/Joe6 旧正文组件的 `joe_*` 类、DOM 属性或专用资源作为兼容性回归基线；仅保留 Halo 原生 HTML、图片、表格、代码块等内容能力的回归检查。

### 7.2 页面级加载

公共 CSS 与页面 CSS 分离；只有页面确实使用的样式才由该页面模板引用。动态特效和第三方 CSS 继续条件加载。是否合并公共样式、是否拆分更细，必须由 Network 与性能基线决定。

### 7.3 min CSS/JS 生成机制

- LESS/JS 源文件作为唯一维护入口。
- 构建时生成压缩产物，不在 PR 中人工编辑 min 文件。
- 禁止 GitHub Actions 将生成后的 min 文件 push 回源分支，消除非快进写回问题。
- 通过确定性输出文件名或构建 manifest 建立模板引用；优先使用确定性文件名，避免 Thymeleaf 无法读取 Vite manifest 的问题。
- 构建后检查每个模板引用的 CSS/JS 文件存在、无旧主题路径、无空文件。
- CI 执行两次干净构建并比较产物清单/哈希，验证可重复性。
- 不要求把生成目录作为源码维护；最终是否提交 `templates/` 由仓库管理策略确认，默认建议忽略本地生成目录、CI 产出 ZIP artifact。

## 8. 静态资源、第三方库和许可证

采用三类资源策略：
1. **原样复制：** 图片、字体、PDF.js cmaps、第三方发行文件等放入 `public/assets/`，首轮不做无证据删除。
2. **参与构建：** 主题自有 JS/LESS 和明确需要处理的资源放入 `src/`。
3. **按需加载：** 大型媒体、代码高亮、数学公式、音乐、相册、特效、天气等只在实际页面/设置启用时加载。

第三方库必须建立清单：名称、版本、上游 URL、文件路径、许可证、是否修改、引用位置、加载页面和体积。许可证不明的库先保留并登记，不在发布前未经核查继续分发，也不凭缺少 LICENSE 文件直接断言无许可证。

对 halo-comment、PDF.js、KaTeX 等大体积资源，先通过静态引用图和浏览器 Network 证据判断是否使用，再决定延迟加载或删除。

## 9. Halo 主题配置、原生评论与 Joe3 内容兼容

### 9.1 主题配置

- 保留全新的 Joe Neo 标识：`theme-joe-neo`、`theme-joe-neo-setting`、`theme-joe-neo-configmap`，最终按 Halo 2.28.1 规范验证。
- 不迁移旧 Joe6 ConfigMap/Setting 值。
- 23 组、289 个字段建立字段 ID → 模板变量/JS/CSS 消费点 → 默认值 → 回归用例映射。
- 不允许在迁移时顺手删除、改名或改变默认值。
- 对 photos 硬编码配置与实际 settings 脱节等问题，在对应功能模块阶段单独修复。

### 9.2 Halo 原生评论

- 保留 Halo 原生 `<halo:comment>` 组件和服务端输出。
- 不重新引入 Waline。
- 评论区样式和评论跳转可逐步模块化，但不改变 Halo 组件本身的提交职责。
- `joe-read-limited` 独立隔离：不覆盖全局 `window.fetch`；评论成功后解锁必须基于 Halo 2.28.1 实际可观察的评论状态/事件或受控请求结果实现。
- 若 Halo 评论组件没有稳定可用的前端契约，先保留安全降级方案，不用猜测的内部 API。
- 必须测试匿名/登录、失败重试、多受限区块、已有评论、重复提交和评论跳转。

### 9.3 旧正文组件兼容策略（已修订）

根据现有 Halo 博客 16 篇文章的编辑态正文及发布快照审计，未发现 Joe3/Joe6 旧正文组件标识或旧主题专用资源依赖。因此，Joe Neo 不继承旧正文组件兼容层：

- 不迁移旧组件注册、解析、渲染及专用样式逻辑。
- 不保留旧组件专用 JS、CSS、短代码或资源路径兼容。
- 不将 joe-mtitle、joe-pdf、joe-mp3、joe-music、joe-mlist、joe-abtn、joe-anote、joe-dotted、joe-cloud、joe-read-limited 等旧标识作为 Joe Neo 的兼容 API。
- 保留 Halo 原生 HTML、图片、表格、代码块等内容渲染能力。
- PDF、MP3、提示框、卡片等确有价值的能力，后续由 Joe Neo 按独立组件体系重新设计和实现，不承诺旧标识兼容。
- 不修改现有文章数据。

上述审计覆盖 16 篇文章的编辑态正文和发布快照，不覆盖 Halo Pages。涉及 Pages 时必须单独审计，不得扩大文章审计结论。删除旧组件相关代码前，仍须检查引用关系，避免误删共享工具函数或通用样式；删除后需回归 Halo 原生内容显示。

## 10. 测试架构

### 10.1 静态和构建检查

- YAML schema/字段结构检查。
- 页面模板和 fragment 文件存在性检查。
- Thymeleaf 关键语法保留检查。
- 主题 ID、Setting、ConfigMap、资源路径一致性检查。
- 模板资源引用存在性检查。
- 源文件与构建产物映射检查。
- ZIP 根目录、theme.yaml、版本号和文件完整性检查。
- 第三方许可证清单完整性检查。

### 10.2 Vitest

用于纯工具函数、数据处理、模块 adapter、URL 处理、配置字段映射和自定义元素工具逻辑。不要把需要 Halo 服务端渲染的模板测试伪装成普通单元测试。

### 10.3 Playwright

覆盖页面导航、搜索、文章目录、代码复制、标签云、暗色模式、相册、评论状态、Joe3 元素和桌面/移动端布局。浏览器测试需要真实 Halo 站点或可重复的 Halo 测试容器，不以静态 HTML fixture 替代最终集成测试。

### 10.4 Halo 2.28.1 集成

至少包含：
- 安装、启用、主题设置读取和保存。
- 首页、文章、页面、分类、标签、归档及扩展页面。
- Halo 原生评论显示和提交。
- Joe3 旧文章内容 fixture。
- 资源路径和外部静态资源配置。
- Thymeleaf 缓存开启时的生产式冒烟测试。

Halo 2.28.1 是既定验收基准。另建议将 Halo 2.28.2 作为额外兼容/安全验证版本，不改变本项目既定 2.28.1 验收项；部署环境版本升级另行决策。

## 11. CI/CD 设计

PR 阻断流程建议：
1. Checkout 固定提交。
2. Setup 固定 Node.js 和 pnpm 版本。
3. `pnpm install --frozen-lockfile`。
4. 格式、Lint、类型检查。
5. Vitest。
6. 模板与配置静态检查。
7. Vite 生产构建。
8. 资源引用与生成物完整性检查。
9. Halo theme package CLI 打包。
10. ZIP 结构与完整性检查。
11. 上传构建 artifact 和测试报告。

发布流程：
- 只在受保护的 tag/release 流程中运行。
- 版本号由单一版本源管理，并校验 `theme.yaml`。
- 不自动 push min 文件或构建输出回业务分支。
- Release 附件必须来自已通过 PR 门禁的同一 commit。
- 失败构建不得创建正式 Release。

## 12. 性能基线与优化门槛

先测量，不先做无证据的压缩或合并。固定设备、浏览器、网络、Halo 版本、页面内容和缓存条件，至少测首页、文章、相册三类页面。

记录：
- Lighthouse Performance、LCP、INP、CLS。
- HTML 首字节、关键 CSS/JS 数量和体积。
- 首屏请求数、第三方请求数、字体和图片体积。
- JS 长任务、控制台异常、资源 404。
- 慢网络和外部服务不可用时的降级表现。

项目目标沿用立项书：Performance ≥90、LCP ≤2.5s、INP ≤200ms、CLS ≤0.1。它们是目标值，不是现状结论；需要注明设备与网络条件，并对不达标项解释原因。

## 13. 分阶段迁移顺序与回滚

| 顺序 | 工作 | 完成证据 | 回滚 |
|---|---|---|---|
| A | 创建独立试验分支，固定原始模板样本 | 分支 SHA、样本哈希 | 删除试验分支 |
| B | 安装 Vite/插件做最小无损构建验证 | 构建日志、round-trip diff | 回到原 Rolldown 基线 |
| C | 验证 Halo 2.28.1 安装与模板渲染 | 安装记录、页面截图、控制台/Network | 不合并试验分支 |
| D | 迁移一个低风险 JS/CSS 页面入口 | 资源映射、关联回归 | 恢复该入口旧 script/link |
| E | 建立 legacy adapter 和页面级 entry | 全局变量/执行顺序测试 | 回退入口文件 |
| F | 逐组迁移模板与资源 | 每组文件清单和快照 | 按组回退 commit |
| G | 引入 Vitest/Playwright 和 CI 门禁 | CI run、报告 | 暂时关闭新增非阻断项，不绕过构建安全门禁 |
| H | 移除旧构建链 | Vite 构建、Halo 实际运行、ZIP 检查全通过 | 保留旧构建链的最后可用 commit/tag |

任何阶段不得删除唯一可用构建链。只有新构建链已在 Halo 环境验证后，才允许移除 Rolldown。

## 14. 阶段 3 工程基础设施实施范围（仅在本稿批准后）

1. 创建 Vite 构建配置和锁定依赖。
2. 建立 templates 生成机制和本地开发说明。
3. 建立模板无损、资源路径和 ZIP 检查脚本。
4. 建立 ESLint/Prettier/Stylelint（按实际必要性选取）。
5. 建立 Vitest 最小运行环境。
6. 建立 Playwright 与 Halo 2.28.1 测试环境。
7. 建立 PR CI 和 Release artifact 流程。
8. 以独立试点证明从干净 checkout 可重复构建。
9. 阶段 3 不处理业务功能重写，不批量改变视觉样式。

阶段 3 验收必须满足项目 `03-stage-acceptance-criteria.md` 的全部条目，且从干净环境可重复构建。

## 15. 阶段 4 功能开发建议顺序

在工程门禁稳定后，建议按依赖由低到高推进：
1. 品牌标识、主题配置和资源路径收口。
2. 模板解析、公共 layout、公共变量和页面渲染。
3. 全局 JS 兼容层、导航、暗色模式和通用交互。
4. 搜索、分页、加载更多、标签云/分类云。
5. 文章目录、代码块、复制、折叠和文章交互。
6. Halo 原生评论、评论跳转和 joe-read-limited。
7. Joe3 自定义元素和 PDF/音视频等媒体。
8. 相册、友链、瞬间、留言等扩展页面。
9. 设置项与功能实现脱节问题。
10. 第三方依赖、性能和安全风险逐项处理。

每次只改一个模块；提交必须包含关联测试和受影响页面冒烟记录。视觉变化必须有对照截图和明确理由。

## 16. 阶段 2 评审清单

以下架构决策已在 2027-01-01 完成评审并获批准。批准仅代表设计方案确认，不代表模板无损验证、Vite 构建或 Halo 2.28.1 运行测试已经通过：

- [x] 同意以 Vite 作为唯一前端构建器，淘汰 Rolldown 的迁移时点按验证结果确定。
- [ ] 同意官方 Halo Vite 插件作为首选，但以模板无损试验为硬门槛。
- [ ] 同意 Halo 运行时 fragment 不能放入 `src/partials/`。
- [ ] 同意先保留 Thymeleaf fragment，不在第一轮引入构建期 include/slot。
- [ ] 同意 `templates/` 是纯构建产物，不能人工维护。
- [ ] 同意 public/assets 首轮保留既有静态资源，不做无证据清理。
- [ ] 同意保留页面级 JS/CSS 加载和旧全局变量兼容层。
- [ ] 同意由构建生成 min 资源，不再由 CI push 回源分支。
- [x] 保留 Halo 原生评论；不继承 Joe3/Joe6 旧正文组件兼容层，保留 Halo 原生内容渲染能力。
- [ ] 同意先建设测试和 CI，再进入功能开发。
- [ ] 同意 Halo 2.28.1 为正式基准，并额外评估 2.28.2。

## 17. 阶段状态

当前状态：**阶段 2 架构设计已批准；阶段 2 设计交付完成。阶段 3 尚未开始。**

批准的关键约束：
- 官方 Halo Vite 插件作为首选，但必须先在隔离试验分支通过模板无损验证；不通过则调整插件集成方式，不修改 Thymeleaf 语义迁就 parser。
- Halo 运行时 fragment 必须作为独立模板输出，不能放入插件跳过的 `src/partials/`。
- 第一轮保留现有 Thymeleaf fragment 调用关系，不引入构建期 include/slot。
- 源 LESS/JS 是唯一维护入口，min CSS/JS 由构建生成；CI 只构建、检查、打包和上传 artifact，不向业务源码分支回推生成文件。

**阶段边界：** 本次批准的是技术架构与迁移方案，不代表官方插件已在 Joe Neo 源码上构建成功，不代表模板 round-trip 已通过，也不代表 Halo 2.28.1 安装或页面测试通过。上述实测必须在阶段 3 的隔离试验和工程基础设施建设中完成。
