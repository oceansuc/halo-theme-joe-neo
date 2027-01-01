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
