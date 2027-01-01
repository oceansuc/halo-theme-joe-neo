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
