# Joe Neo v1.0.0 阶段 1：初步源码审计记录

> 状态：进行中。本文仅记录目前已读取并核验的 GitHub 元数据和部分关键文件，不是完整源码审计报告，不代表全部模板、脚本和资源已经审计完毕。

## 1. 审计基线

| 项目 | 当前核验结果 |
|---|---|
| 源仓库 | [oceansuc/oceansuc-halo-theme-joe6](https://github.com/oceansuc/oceansuc-halo-theme-joe6) |
| 源分支 | feature/remove-waline |
| HEAD | `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61` |
| Tree SHA | `e85d67dba3cff529d729e6c9c7f1940774f98639` |
| HEAD 提交 | Rebuild minified JavaScript assets |
| HEAD 父提交 | `768dece35d39d2a09513aa9222b0d4397d732c05` |
| 最后核验 | 2027-01-01 |
| 审计方式 | GitHub API 只读检查 |

原仓库和分支保持不变。Joe Neo 仓库目前只保存项目管理文件和审计记录，尚未导入主题源码。

## 2. 仓库资产统计

递归 Git tree 返回 2,258 项，未标记截断：

- 文件：2,156 个。
- 目录：102 个。
- 文件声明大小合计：约 28,097,143 bytes（约 26.8 MiB；不等于 Git 仓库实际压缩体积）。
- PNG：1,350 个。
- PDF.js 字符映射文件（bcmap）：168 个。
- SVG：123 个。
- 根目录 HTML 模板与第三方 viewer HTML 合计：60 个 HTML 文件。

主要目录：

- `.github/`：Issue 模板和发布 Workflow。
- `docs/`：VitePress 文档。
- `templates/`：Halo 页面模板、模块、CSS、JS 和静态资源。
- `gradle/`：Gradle Wrapper。
- `templates/assets/`：CSS、JS、图片、字体、第三方库、动画和其他资源。

### CSS/JS 初步资产

| 类型 | 源文件 | 压缩文件 |
|---|---:|---:|
| 根目录 LESS | 14 | 14 个 min CSS |
| 根目录 JS | 11 | 11 个 min JS |

此处只统计 `templates/assets/css/` 和 `templates/assets/js/` 的直接子文件；第三方库内部文件不计入上述源文件数量。

## 3. 当前构建系统

已读取：

- `package.json`
- `rolldown.config.mjs`
- `pnpm-workspace.yaml`
- `settings.gradle`
- `build.gradle`
- `.github/workflows/release.yml`

当前实际构建不是 Vite：

- `package.json` 的 `build` 脚本为 `pnpm build-only && theme-package`。
- `build-only` 使用 `rolldown -c`。
- Rolldown 版本为 `1.0.0-beta.58`。
- CSS 使用 Less 与 PostCSS 插件。
- 安装包由 `@halo-dev/theme-package-cli` 生成。
- 包管理器固定为 pnpm 10.26.0。
- 发布 Workflow 使用 Node.js 22。

`rolldown.config.mjs` 直接扫描 `templates/assets/js` 下的 JS 文件和 `templates/assets/css` 下的 LESS 文件，输出到对应 `min/` 目录；JS 输出 IIFE 格式并关闭 tree-shaking。

### 构建流程风险

现有 Release Workflow 的步骤名为 “Commit rebuilt minified JavaScript”，并且只检查和提交 `templates/assets/js/min`。但 Rolldown 配置也会生成 min CSS。由此存在一个需要验证的问题：LESS 源文件变化后，压缩 CSS 是否会留在工作区而没有同步提交。

不得在未验证构建实际行为前直接修改该流程。

## 4. 主题标识和资源路径初步发现

### theme.yaml

文件：`theme.yaml`

已核验：

- `metadata.name: theme-Joe6`
- `spec.displayName: Theme Joe6`
- `settingName: theme-Joe6-setting`
- `configMapName: theme-Joe6-configMap`
- `version: 1.6.6`
- `requires: >=2.22.2`

当前声明的 Halo 最低版本尚不能证明 Halo 2.28.1 的实际兼容性，后续需要运行环境验证。

### settings.yaml

文件：`settings.yaml`

- 第 4 行：旧 settingName。
- 第 186、200、812、995、1009、2536 行：共 6 处硬编码 `/themes/theme-Joe6/` 资源路径。
- 第 3021–3022 行：设置文案仍显示 Joe6 主题信息。

### 模板与脚本

已确认以下位置仍存在旧标识或路径：

- `templates/modules/config.html`：第 38、90 行等包含 Joe6 配置日志；第 137、155、162、167、232、247、255 行使用旧主题资源路径。
- `templates/modules/themeSettingVariable.html`：第 83 行默认资源基路径仍为 `/themes/theme-Joe6`。
- `templates/modules/key_css.html`：第 25 行使用旧资源基路径；第 46 行暗色主题默认色为 `#6D6969`，该设计值必须保留。
- `templates/modules/common/blogger.html`：第 21 行存在旧主题资源路径。
- `templates/assets/js/custom.js`：第 808 行包含根据旧主题路径判断 DPlayer 资源目录的逻辑。
- `templates/assets/js/common.js`：第 574、594、1086、1104 行使用 `[Joe6]` 日志前缀。
- `templates/modules/common/footer.html`：页脚署名仍显示 Joe6。

这些属于后续品牌和资源路径审计对象，不得简单全局替换，必须先识别运行逻辑和外部引用。

## 5. 文档和发布配置

### 文档

已确认：

- `README.md`：标题、主题说明、安装说明和仓库/Release 链接均使用 Joe6。
- `docs/docs/.vitepress/config.mts`：title、description、base、导航、侧栏、GitHub 链接均使用 Joe6 路径。
- `docs/docs/guide/what-is-joe6.md`：文件名和内容需要纳入品牌迁移审计。
- `templates/assets/img/Joe6.svg`：需要核验 SVG 内部标题、署名和来源说明。
- `docs/docs/public/logo.svg`：需确认与主题 Logo 的用途关系。

### 构建与发布

- `settings.gradle`：项目名为 `halo-theme-joe6`。
- `.github/workflows/release.yml`：concurrency group 为 `joe6-release`；包名为 `theme-Joe6-${VERSION}.zip`；Release 标题为 `Joe6 ${VERSION}`。
- Workflow 监听 `main` 和 `feature/remove-waline`。
- Workflow 会在非 main 分支尝试自动提交重建的 min JS。
- 当前构建包验证包括 ZIP 存在性和 `unzip -t`，但未看到 Halo 真实安装和页面运行测试步骤。

## 6. 评论实现初步核验

已确认：

- `templates/modules/macro/comment.html` 使用 Halo 的 `<halo:comment>`。
- `templates/post.html` 通过公共评论片段调用评论组件。
- `templates/assets/js/post.js` 包含评论跳转逻辑，并尝试定位 Halo 评论组件。
- `templates/assets/js/custom.js` 中 `joe-read-limited` 的实现仍出现 `commentWidgetPlugin` 命名、对 `window.fetch` 的临时包装，以及 Halo comments API 请求。

当前没有发现主题模板继续调用 Waline 的证据，但完整 Waline 遗留检查尚未完成。特别是 `joe-read-limited` 与 Halo 原生评论组件的交互必须独立审计，不能因为普通评论已使用 Halo 组件就认定评论解锁功能全部兼容。

## 7. Joe3 内容组件兼容性

`templates/assets/js/custom.js` 当前可见的自定义元素标识包括：

- `joe-mtitle`
- `joe-mp3`
- `joe-music`
- `joe-mlist`
- `joe-abtn`
- `joe-anote`
- `joe-dotted`
- `joe-cloud`
- `joe-read-limited`

`joe-pdf` 在当前 JS 文件的组件注册位置为注释状态，相关 PDF.js viewer 资源仍存在于仓库。需要进一步核验实际文章内容、旧实现和模板依赖，不能直接删除 PDF.js 资源或宣称该标签可用。

兼容性审计还必须覆盖对应 CSS 类名、DOM 结构、事件处理、播放器资源和 Halo 内容渲染行为。

## 8. GitHub Actions 近期记录

检查了源分支最近 5 次 Workflow 运行：

- 2 次成功。
- 3 次失败。
- 已检查的失败运行中，依赖安装和 “Build and package” 步骤成功，失败发生在 “Commit rebuilt minified JavaScript” 步骤。
- 最新一次运行成功，后续生成了 HEAD 为 `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61` 的 min JS 重建提交。

目前没有取得失败步骤的完整日志，因此不能断言失败原因。并发提交、推送竞争或其他 Git 操作问题都只能作为待查假设。

## 9. Halo 官方 Vite Starter 对照

已只读检查 Halo 官方仓库：

[halo-dev/theme-vite-starter](https://github.com/halo-dev/theme-vite-starter)

当前主分支的 package.json 使用：

- `@halo-dev/vite-plugin-halo-theme`
- `vite`
- `vite-plus`
- `typescript`
- `@halo-dev/theme-package-cli`

其 `vite.config.ts` 使用 `haloThemePlugin()`，并从 `vite-plus` 导入配置函数。该项目使用 `src/` 作为模板和前端资源开发目录。

这证明 Halo 官方已有 Vite 主题工程路线，但不能直接证明 Joe6 当前模板和资源可以无修改迁入。阶段 2 必须重点比较：

1. 官方插件对 Thymeleaf 模板语法的处理。
2. 主题模板输出路径。
3. CSS、JS 和静态资源 URL 规则。
4. 当前 LESS 构建结果与新工具的视觉差异。
5. 多页面入口及页面级资源拆分。
6. 主题包 CLI 的输入目录和输出行为。
7. 第三方库和大量静态资源的处理方式。

## 10. 下一步审计工作

- 完整梳理所有模板的路由、Finder/API 和模块引用。
- 审计全部 JS 源文件及 min 文件的引用关系。
- 检查 CSS/LESS 导入、重复规则、全局变量、响应式和暗色模式。
- 核对图片、字体、第三方库是否被引用及其许可证。
- 全面搜索旧品牌、Waline 遗留和资源 URL。
- 追踪 Joe3 自定义组件的完整渲染链。
- 检查 Halo 2.28.1 模板/API 兼容性。
- 形成完整功能矩阵、依赖图、问题清单和回归测试基线。

**当前结论：** 阶段 1 已完成基线确认和关键工程文件的初步检查，但尚未达到完整审计验收条件。当前不修改源码、不迁移代码、不接入 Vite。
