# Joe Neo Phase C：模板与资源边界静态审计

- 日期：2027-01-01
- 分支：`phase-4/source-integration-plan`
- 上游固定基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 本次修改后 HEAD：`a5dde8728f10875a37fe929b554f4e9394fdbc4a`
- 状态：**静态边界检查已推进；构建及运行验证按用户要求暂缓，Phase C 不标记为最终验收通过**

## 1. 本轮范围

按 Phase C 检查 Astro 配置依赖、页面入口映射、Halo Thymeleaf 标签处理、主题资源路径、public 资源存在性，以及构建输出目录管理。本轮不执行 pnpm、Astro、Halo 或浏览器测试。

## 2. 发现并修复的结构缺口

### 2.1 Astro 配置引用的四个集成文件缺失

`astro.config.mjs` 引用了以下文件，但它们在 Joe Neo 分支中原先不存在：

- `integrations/css-layers.ts`
- `integrations/icons.ts`
- `integrations/module-preload.ts`
- `integrations/thymeleaf-tags.ts`

这些文件在固定 Joe Next 上游 commit 中存在。缺失会使 Astro 配置的静态模块依赖不完整。本轮从固定 commit 恢复四个文件，并将内部集成名称 `theme-joe-next:module-preload`、`theme-joe-next:thymeleaf-tags` 改为 Joe Neo 名称；未改写其功能逻辑。

### 2.2 被 package scripts 引用的维护脚本缺失

根 `package.json` 暴露了 `settings:defaults` 和五个 `qa:*` 命令，但对应脚本未全部导入。本轮从固定上游 commit 恢复：

- `scripts/settings-defaults.ts`
- `scripts/qa/a11y.mjs`
- `scripts/qa/screenshots.mjs`
- `scripts/qa/shared.mjs`
- `scripts/qa/size.ts`
- `scripts/qa/snapshot.mjs`

未执行这些命令，因此只确认文件和 package script 路径已恢复，不代表命令运行成功。

### 2.3 测试脚本 glob 与测试文件实际目录不一致

上游测试文件已归档到 `tests/upstream-joe-next/`，但根 `package.json` 的 test 脚本仍指向 `tests/*.test.ts`。本轮将其改为：

```sh
node --experimental-strip-types --test tests/upstream-joe-next/*.test.ts
```

此项只修正脚本路径，未运行测试，也未验证 Node 当前环境对该命令的执行结果。

## 3. 模板和资源静态检查结果

### 3.1 页面入口和 Halo 自定义页面模板

`theme.yaml` 声明的四个自定义页面模板：

- `page_about.html`
- `page_leaving.html`
- `page_links.html`
- `page_friends.html`

均能在 `src/pages/` 找到对应 Astro 页面源文件。该检查只确认源文件映射存在，不证明构建后输出文件名和 Halo 实际路由完全正确。

### 3.2 主题静态资源

从 `settings.yaml` 提取到 59 处 Joe Neo 主题资源路径，涉及 57 个唯一资源路径；逐项与 `public/assets/` 文件树比对，缺失数为 0。

主题元数据 logo 路径 `/themes/theme-joe-neo/assets/logo/logo.png` 对应的 `public/assets/logo/logo.png` 存在。

### 3.3 生成目录边界

`.gitignore` 已忽略 `templates/`、`dist/` 和 `ui-plugin/dist/`，符合将 Astro templates 和打包输出作为生成产物管理的约定。当前 Git tree 中没有提交生成后的 `templates/`，不应手工创建或编辑该目录。

### 3.4 Thymeleaf 运行时边界

已恢复的 `integrations/thymeleaf-tags.ts` 负责在 Astro 构建后恢复 `th:block` / `halo:comment` 等命名空间标签，并处理主题设置默认值和脚本位置；页面源文件仍保留 Halo 的 `th:*` 属性及运行时表达式。

本轮没有构建输出，因此不能断言所有 Thymeleaf 表达式、注释、inline JavaScript、Halo fragment 和 HTML 特殊结构均无损。也没有把 Halo fragment 改成构建期 include/slot。

## 4. 文件差异与保留策略

对固定上游树的差异核对显示，Joe Neo 分支并非简单逐文件复制：上游 CI 工作流与 Joe Neo 项目验证工作流分开保留；上游测试和文档已归档到独立目录；上游许可证文本以 `LICENSE.JOE-NEXT` 保留；不需要进入主题运行包的编辑器配置和上游截图目录没有按原路径复制。

本轮只恢复配置明确引用且缺失的四个 Astro integration 文件，以及 package scripts 明确引用的维护脚本。没有整体覆盖 `.github/`、`docs/`、`tests/`。

## 5. 本轮修改提交

- 四个 Astro integrations：`aca20744`、`c573c7c1`、`0212a80a`、`439cd11f`
- 恢复设置生成与 QA 脚本：`5303eb92`、`90070c91`、`e1bfe621`、`c0da06f0`、`936f8193`、`e532ba98`
- 修正测试脚本路径：`a5dde872`

## 6. 尚未完成与验收边界

以下项目明确暂缓：

- `pnpm install --frozen-lockfile`
- `pnpm check`
- `pnpm test`
- `pnpm build`
- 两次 clean build 可重复性比较
- Halo 2.28.1 安装、启用、设置保存、页面渲染和插件回归
- 最终 ZIP 结构及资源完整性检查

此外，本轮只对 Astro 页面映射、settings 资源引用及配置依赖做了针对性静态检查，不等于对所有源码文件完成了逐字节或全量遗留品牌标识扫描。

**结论：** Phase C 中发现的明确缺失构建依赖和脚本路径问题已修复；资源引用的静态存在性检查无缺失。模板语义完整性、完整构建和 Halo 运行时验收仍未完成。不得将本报告描述为完整构建或 Halo 兼容性通过。

## 7. Phase C 后续源码边界与旧标识检查（2027-01-01）

本轮继续读取当前分支文件树及关键源码文件，检查主题身份、Halo 模板边界、资源路径和辅助 QA 代码。没有执行构建、测试或 Halo 运行验证。

### 7.1 关键模板边界复核

- `src/pages/layout.astro` 保留 Halo 插件页面使用的 `th:fragment="html (head, content)"` 契约，并通过 `th:replace` 注入调用方 head/content；没有改成 Astro 编译期 slot 替代 Halo fragment。
- `src/layouts/BaseLayout.astro` 保留 Halo 运行时 `th:lang`、`th:attr`、`th:with`、`th:if`、`th:classappend` 等属性。
- `src/components/head/Head.astro` 保留站点图标、主题资源和条件属性的 Thymeleaf 表达式。
- `src/components/head/ConfigScript.astro` 保留 `th:inline="javascript"` 与 SpEL 配置序列化表达式。
- `integrations/thymeleaf-tags.ts` 的处理顺序仍为命名空间标签恢复、主题设置默认值处理、尾部脚本位置调整；此处为源码阅读结论，不是构建后模板无损证明。
- `integrations/module-preload.ts` 仅在构建后处理模块预加载链接及入口脚本属性，不改写 Halo `th:*` 表达式。

### 7.2 页面入口映射

复核 `theme.yaml` 的四个自定义页面映射，`page_about.html`、`page_leaving.html`、`page_links.html`、`page_friends.html` 分别有对应的 `src/pages/page_about.astro`、`page_leaving.astro`、`page_links.astro`、`page_friends.astro`。同时确认首页、文章、普通页面和 404 的 Astro 源入口存在。输出文件名仍需通过构建确认。

### 7.3 发现并修正的 Joe Next 运行时残留

以下残留不属于应保留的上游来源声明，已改为 Joe Neo：

| 文件 | 原残留 | 修正 |
|---|---|---|
| `src/config/setting-defaults.ts` | 三项默认资源路径指向 `/themes/theme-joe-next/` | 改为 `/themes/theme-joe-neo/` |
| `src/config/theme-config.ts` | 配置解析警告前缀 `[joe-next]` | 改为 `[joe-neo]` |
| `src/scripts/features/bookmarks-store.ts` | localStorage 键 `joe-next:bookmarks` | 改为 `joe-neo:bookmarks` |
| `scripts/qa/shared.mjs` | QA 颜色模式 localStorage 键 `joe-next:color-mode` | 改为 `joe-neo:color-mode` |

`settings.yaml` 中对应默认值已经使用 Joe Neo 资源路径；因此没有对该文件做无变化提交。设置默认值生成器仍以 `settings.yaml` 为来源。

### 7.4 有意保留的上游名称

`NOTICE`、`LICENSE.JOE-NEXT`、上游文档/测试归档目录，以及源码导入工作流中用于定位固定上游仓库和 commit 的 Joe Next 字样，属于来源、许可或导入用途，不是主题运行身份，不应机械替换。

### 7.5 本轮检查边界

本轮检查了当前分支完整 Git tree（493 个文件条目，tree 未截断）以及上述关键模板、配置、资源、集成、QA 和 UI 插件文件。由于 GitHub 文件读取接口没有提供针对该非默认分支的一次性全仓内容 grep，本轮**不宣称已经逐字扫描全部 493 个文件**；未读取的源码文件仍可能存在其他遗留字符串。Phase B 全仓身份审计和 Phase C 全量模板源码边界检查仍未完成。

**结论：** 已修复本轮实际定位到的 4 处运行时身份残留；关键 Halo 模板契约在源文件中仍保留。完整全仓旧标识扫描、构建输出 round-trip 和 Halo 运行时验证仍未完成。


## 8. 剩余源码旧标识全量扫描（2027-01-01）

### 8.1 扫描范围与方法

以本轮扫描起始提交 `84c2e95fd29c20ecaa7e6d367190085137af1b1b` 的完整 Git tree 为固定对象，逐个读取源码 blob，而非使用默认分支 Code Search。扫描覆盖：

- `src/`、`integrations/`、`ui-plugin/src/` 下 221 个 Astro、TypeScript、JavaScript、Vue、HTML、JSON、YAML 等源码/配置文件；
- `src/` 下 51 个 CSS/SCSS 文件；
- 合计 **272 个源码文件**。

重点检索 `joe-next`、`JoeNext`、`theme-joe-next`、`Joe Next`、旧主题资源 URL，以及 `localStorage` / `sessionStorage` 访问和存储键。之后对本轮命中的文件进行修复，并在最新分支逐项复查命中文件。

### 8.2 发现并修正的身份残留

| 类别 | 文件/位置 | 处理 |
|---|---|---|
| 前台品牌显示 | `src/components/layout/Footer.astro` | 页脚主题链接从 Joe Next 改为 Joe Neo |
| 运行时诊断前缀 | `src/config/icons.ts`、`src/scripts/content/exif.ts`、`poster.ts`、`core/lifecycle.ts`、`core/page-scripts.ts`、`features/category-tabs.ts`、`features/enhancements.ts`、`features/footer.ts`、`pages/index.ts`、`pages/photos.ts` | `[joe-next]` 统一改为 `[joe-neo]` |
| 前台控制台身份 | `src/scripts/features/enhancements.ts` | 控制台版本横幅改为 `Theme Joe Neo`；保留 Joe3 来源署名 |
| 样式注释 | `src/styles/pages/post-hero.css` | Joe Next 文章封面注释改为 Joe Neo |
| 侧栏标签页会话状态 | `src/scripts/features/aside-tabs.ts` | `joe-next:aside-tab` 改为 `joe-neo:aside-tab` |
| 控制台状态 | `src/scripts/features/console-content.ts`、`console.ts` | console-view、resume、console 偏好键统一改为 Joe Neo 命名空间 |
| 音乐/阅读进度/点赞/访客记录 | `music.ts`、`resume-bar.ts`、`upvote.ts`、`visitor.ts` | 相关 localStorage/sessionStorage 键从 `joe-next:` 改为 `joe-neo:` |
| 明暗模式 | `ConfigScript.astro`、`features/color-mode.ts` | 首屏读取和用户切换写入统一使用 `joe-neo:color-mode`，避免两处键名不一致 |

`src/scripts/core/storage.ts` 是通用存储封装，不自行定义主题键；实际调用方键名由各功能模块提供。UI 插件作者天气键已是 `joe-neo:author-city`，保持不变。

### 8.3 资源 URL 与身份扫描结论

- 在本轮覆盖的源码和样式文件中，没有发现仍指向 `/themes/theme-joe-next/` 的运行时资源 URL。
- 此前 `settings.yaml` 的 57 个唯一主题资源路径均已映射到现存 `public/assets/` 文件；默认头像、缩略图和友链 Logo 路径均为 Joe Neo。
- 本轮在 272 个源码文件中发现的 Joe Next 运行时/品牌残留已逐项修正。对本轮命中的 18 个文件在最新分支复查，旧标识命中数均为 0。
- 有意保留的上游来源信息仅在 NOTICE、LICENSE、上游归档材料及固定源码导入流程中保留；不把这些来源声明改成 Joe Neo 自创内容。

### 8.4 存储键变更影响

旧浏览器中的 Joe Next 键值不会自动复制到 Joe Neo 命名空间。收藏、音乐状态、控制台偏好、访客历史、阅读恢复、侧栏标签、点赞本地状态和明暗模式等浏览器端状态会从新的键空间重新开始。这符合独立主题身份隔离，但意味着不会自动迁移旧主题浏览器本地状态；本轮未增加迁移层。

### 8.5 本轮仍未执行

本轮只做静态 blob 扫描和文本修改，没有执行 pnpm、Astro build、单元测试、浏览器或 Halo 运行验证。存储键变更后的实际行为、模板构建输出以及 Halo 运行时效果尚未验证。

**结论：** Phase C 要求的剩余源码文件旧标识扫描已覆盖 272 个源码/样式文件；本轮定位的运行时品牌、存储命名空间和样式注释残留均已修复。该结论不代表构建、测试或 Halo 运行验收通过。

## 9. 模板入口与 Halo 特殊结构静态核对（2027-01-01）

### 9.1 Astro 页面入口清单

当前 `src/pages/` 下共有 20 个 Astro 页面入口：

- 标准主题页面：`index`、`post`、`page`、`archives`、`category`、`tag`、`author`、`categories`、`tags`；
- 插件/扩展相关页面：`links`、`moment`、`moments`、`photos`、`equipments`；
- 自定义页面：`page_about`、`page_leaving`、`page_links`、`page_friends`；
- 插件页面布局：`layout`；
- 错误页：`error/404`。

`theme.yaml` 中四个 `customTemplates.page[].file` 分别为 `page_about.html`、`page_leaving.html`、`page_links.html`、`page_friends.html`，与四个同名 Astro 页面入口对应。此处确认的是源码命名映射；最终输出目录及文件名仍须在构建后核对。

### 9.2 Halo fragment 与组件插槽边界

- `src/pages/layout.astro` 是 Halo 插件页面的运行时布局模板，保留 `th:fragment="html (head, content)"`，并通过 `th:replace` 注入调用方提供的 head/content。
- `src/layouts/BaseLayout.astro` 是主题自身页面的 Astro 布局，使用 Astro 组件 slot 组合内容；它不替代 `src/pages/layout.astro` 的 Halo fragment。
- 本轮读取的主题组件没有发现需要另行改写为 Astro include/slot 的 Halo fragment 定义；`th:replace` 仍留在 Halo 页面布局中。
- `src/components/post/CommentSection.astro` 使用 `<halo-comment>` 作为源码占位标签；构建后由 `restoreNamespacedTags()` 还原为 Halo 可识别的 `<halo:comment>`。
- `src/components/head/ConfigScript.astro` 使用 `<script is:inline th:inline="javascript" set:html={configScript} />`。它是需要重点检查的 inline JavaScript/Thymeleaf 交界点，不能被改为 Astro 会打包处理的普通脚本。
- `src/components/post/ArticleBody.astro` 及自定义页面保留 `th:utext`，内容由 Halo 在运行时解析输出；不得在构建期预渲染或转义成普通文本。

### 9.3 构建后处理的静态边界

`integrations/thymeleaf-tags.ts` 的处理对象是构建输出目录中的 HTML 文件，且递归遍历时跳过 `assets/`。处理顺序为：

1. 将源码占位标签 `th-block`、`halo-comment` 还原为命名空间标签；
2. 在带双引号的 `th:*` 属性及 Thymeleaf inline expression 区域内，为设置引用补齐默认值；
3. 将 Astro 输出在 `</html>` 后的尾部脚本移至 `</body>` 前。

`integrations/module-preload.ts` 另行处理模块预加载链接和入口脚本的 async 属性；从源码逻辑看，它不主动改写 `th:*`、Halo fragment 或 inline script 内容。以上为静态源码阅读结论，尚未以实际构建产物验证。

### 9.4 当前静态结论与待验证项

- 源码中确认保留了 Halo fragment、Halo comment 扩展点、Thymeleaf inline JavaScript、`th:utext` 和动态 `th:*` 属性。
- Astro 组件 slot 只用于主题自身组件组合；Halo 插件页面仍依赖独立的 `html(head, content)` fragment。
- 4 个自定义页面映射与源码文件名对应。
- 仍未验证 Astro 编译后自定义标签、命名空间属性、HTML 注释、inline script、fragment 表达式及 `error/404` 输出路径是否逐项保持预期。
- 未执行 `pnpm build:templates`、`pnpm build`、模板 round-trip 或 Halo 2.28.1 页面验证。

**结论：** 本轮完成了页面入口清单、四个自定义页面映射和关键 Halo 特殊结构的源码级核对。没有发现需要立即修改的 fragment/slot 结构替换问题；构建产物无损性仍未证明，Phase C 不得标记为最终通过。

### 9.5 主题资源路径与静态文件边界补充

进一步交叉检查了 `theme.yaml`、`astro.config.mjs`、`settings.yaml`、`src/config/setting-defaults.ts` 及主要 Head/动态样式/图标组件：

- Astro `base` 与 Halo 主题资源目录均为 `/themes/theme-joe-neo`。
- `theme.yaml` 的主题 Logo 路径 `/themes/theme-joe-neo/assets/logo/logo.png` 对应 `public/assets/logo/logo.png`。
- 设置默认值中的头像、缩略图、友链 Logo 三条硬编码路径均使用 Joe Neo 主题前缀，且对应 `public/assets/images/` 文件存在。
- 本轮复核的 Head、动态样式、图标、云组件、轮播组件和版权组件没有发现额外硬编码的旧主题资源 URL。
- 此前对 `settings.yaml` 的 57 个唯一资源引用所做的文件存在性检查仍作为基线；本轮未改变这些资源引用，也未移动 `public/assets/` 文件。

上述仅是源码路径与 Git tree 文件存在性的静态核对。Astro 是否按预期将 `public/assets/` 原样复制到最终主题包，以及 Halo 运行时 URL 是否返回成功，仍需构建和运行验证。

## 10. Astro 构建输入、输出与 Halo 主题包边界（2027-01-01）

### 10.1 构建流水线

根 `package.json` 的生产脚本顺序为：

```sh
astro build
pnpm build:ui
theme-package
```

对应关系：

| 步骤 | 输入 | 预期输出 | 下游用途 |
|---|---|---|---|
| Astro build | `src/`、`public/`、`integrations/`、`astro.config.mjs` | `templates/` | Halo 前台模板和静态资源 |
| UI plugin build | `ui-plugin/src/`、`ui-plugin/vite.config.ts` | `ui-plugin/dist/` | Halo Console/UC 主题 UI provider |
| theme-package | `templates/`、`ui-plugin/dist/`、根元数据/说明/许可证 | `dist/theme-joe-neo-1.7.0.zip` | Halo 安装包 |

`astro.config.mjs` 指定 `outDir: "./templates"`、`build.assets: "assets"`、`build.format: "file"`，并以 `base: "/themes/theme-joe-neo"` 生成主题资源 URL。Astro 的默认 public 目录是根 `public/`；该目录当前 118 个文件全部位于 `public/assets/`，因此按 Astro public 目录规则应复制到 `templates/assets/`，而不是作为独立的顶层主题目录。此项仍需实际构建产物确认。

### 10.2 Halo 主题包所需目录

Halo 官方主题目录约定要求模板位于 `templates/`、静态资源位于 `templates/assets/`；主题 UI provider 的完整构建产物位于 `ui-plugin/dist/`。根目录还需保留 `theme.yaml`、`settings.yaml`、可选的 `annotation-setting.yaml` 等元数据文件。

当前配置对应关系：

- `theme.yaml`：根目录存在，主题 ID 为 `theme-joe-neo`。
- `settings.yaml`、`annotation-setting.yaml`：根目录存在。
- `templates/`：Astro 输出目录，当前未提交，符合生成产物管理原则。
- `ui-plugin/dist/`：Vite 默认输出目录，当前未提交，符合生成产物管理原则；Halo 需要完整目录，不能只拷贝入口 JS。
- `dist/`：主题 ZIP 输出目录，不应被再次打包进主题 ZIP。

### 10.3 默认打包规则核对与发现的遗漏

根 `package.json` 调用无参数的 `theme-package`。根据 Halo 官方打包文档，CLI 默认收集 `templates/**`、`ui-plugin/dist/**`、根 YAML/YML 文件、`README.md`、根 `LICENSE`、`i18n/**` 和根截图文件；输出名称使用 `metadata.name` 与 `spec.version` 组合。

**发现：** 仓库原先只有 `LICENSE.JOE-NEXT`，没有根级 `LICENSE`。默认打包规则只收集名为 `LICENSE` 的文件，因此上游 CC BY-NC-SA 4.0 完整许可文本不会随默认 ZIP 一起分发；`NOTICE` 与 `LICENSE.JOE-NEXT` 也不在默认收集名单中。这会使 README 中原有的许可文件链接在主题 ZIP 内失效。

**已修复：**

- 新增根级 `LICENSE`，内容与 `LICENSE.JOE-NEXT` 逐字节一致（20,840 字符，Git blob SHA 相同），不改写上游许可文本。
- 更新根 `README.md`：明确列出上游项目、作者 Handsome&Jevon、固定 commit、Joe Neo 的修改范围、CC BY-NC-SA 4.0 名称和官方许可 URL；并说明根级 `LICENSE` 会进入默认 Halo ZIP。
- 原有 `LICENSE.JOE-NEXT` 和 `NOTICE` 继续保留在源码仓库，未删除。

因此默认包中的 `README.md` 与 `LICENSE` 可以共同提供来源、作者、修改说明及完整许可文本；仓库仍保留详细 NOTICE 作为补充记录。

### 10.4 生成目录与忽略规则

`.gitignore` 忽略 `templates/`、`dist/`、`ui-plugin/dist/`、`.astro/` 和 `node_modules/`。这些目录分别是构建输出、打包输出、UI 构建输出、Astro 生成类型和依赖缓存，不应提交生成文件。默认 `theme-package` 收集规则会显式收集 `templates/` 与 `ui-plugin/dist/`，因此被 Git 忽略不等于不会进入 ZIP。

当前没有 `i18n/` 目录、根截图文件或 `public/` 中 assets 以外的文件；这些属于可选项，不构成遗漏。根级 `pnpm-workspace.yaml` 可能因 CLI 收集根 YAML 的规则进入 ZIP，属于开发元数据冗余，不影响 Halo 必需目录结构；本轮不为消除此项引入定制打包流程。

### 10.5 静态验收结果与未验证事项

已静态确认：

- 构建脚本顺序包含 Astro 模板构建、UI plugin 构建和主题打包。
- Astro 输出目录、资源子目录和主题 base 与 Halo 主题目录约定一致。
- `public/` 的 118 个文件均位于 `public/assets/`。
- UI plugin 使用 Halo theme provider 的 Vite 配置，预期输出 `ui-plugin/dist/`。
- 默认打包规则要求的根 `LICENSE` 缺失问题已修复；新 LICENSE 与上游许可证文本完全一致。
- `templates/`、`ui-plugin/dist/`、`dist/` 均作为生成目录忽略，没有手工创建或提交构建产物。

仍未验证：

- Astro 是否实际输出所有 20 个页面及四个自定义页面的准确 HTML 文件名；
- `public/assets/` 是否完整复制到 `templates/assets/`，以及所有生成 HTML URL 是否与 `base` 一致；
- UI plugin 是否生成完整 ESM `ui-plugin/dist/`，包括 `ui-plugin.json`、入口、异步 chunks 和 assets；
- CLI 实际 ZIP 是否包含 `templates/**`、完整 `ui-plugin/dist/**`、根 YAML、README 和 LICENSE，且 ZIP 根目录没有额外包装目录；
- 两次 clean build 的模板与 ZIP 内容是否可重复。

**本轮不执行** `pnpm install`、`pnpm build`、`theme-package`、ZIP 解包或 Halo 安装验证。Phase C 的构建输入/输出边界静态检查已完成本轮核对并修复许可证打包遗漏；构建产物和最终 ZIP 仍未验收，Phase C 不标记为最终通过。

参考：Halo 官方[主题目录结构](https://docs.halo.run/developer-guide/theme/structure)、[UI 扩展](https://docs.halo.run/developer-guide/theme/ui-plugin)、[构建与打包](https://docs.fit2cloud.com/halo/developer-guide/theme/packaging/)。

