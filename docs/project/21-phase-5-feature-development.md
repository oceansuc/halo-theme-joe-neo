# Phase 5 — Joe Neo v1.0.0 功能开发与 Joe6 视觉基准

- 开发分支：`phase-5/feature-development`
- 产品版本：`1.0.0`
- 工程源码：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 视觉设计基准：`oceansuc/oceansuc-halo-theme-joe6@b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`
- 目标 Halo：2.28.1
- 状态：Batch 1 已通过 CI 与 Halo 2.28.1 运行回归；Batch 2 首轮 Header、导航、移动端抽屉、侧栏和 Footer 改进已提交，等待新一轮 CI 验证。

## 1. 本阶段约束

1. Joe Next 作为工程源码基础；Joe6 作为权威视觉设计基准。不得合并两套源码。
2. 保留 Joe6 的视觉语言、布局观感、配色和成熟交互；偏离需有明确理由并记录。
3. 不迁移旧 Joe6 主题配置。
4. 不恢复旧 Joe3/Joe6 自定义组件兼容层；Halo 原生 HTML、图片、表格、代码块等内容渲染仍需保持。
5. 不引入 Waline；使用 Halo 原生评论。
6. 每批改动保持小范围，先做关联测试，再进入下一批。
7. 主题版本统一为 Joe Neo v1.0.0；不得沿用 Joe6 历史版本号作为 Joe Neo 产品版本。

## 2. Joe6 视觉基线采样

| 视觉维度 | Joe6 固定基线 | Joe Neo Phase 5 首批目标 |
|---|---|---|
| 浅色主题色 | `#1A73E8` | `#1A73E8` |
| 暗色主题色 | `#6D6969` | `#6D6969` |
| 字体 | Helvetica Neue / Helvetica / PingFang SC / Hiragino / Microsoft YaHei | 恢复 Joe6 字体栈 |
| 外层圆角 | 8px | 8px |
| 内层圆角 | 4px | 4px |
| 图片圆角 | 5px | 5px |
| 页面背景 | #efefef，20px 双向网格纹理 | 恢复 Joe6 网格纹理 |
| 暗色页面底色 | #232323 | #232323 |

本表只锁定当前确认的全局设计 token，不代表所有页面细节已完成视觉对齐。首页、文章、导航、侧栏、卡片、评论、友链、相册和移动端仍需逐页对照 Joe6 参考实现。

## 3. Phase 5 开发批次

### Batch 1 — 全局视觉基础

**本批已完成基础实现并通过 CI 与 Halo 2.28.1 运行回归。**

- `src/styles/base/tokens.css`：字体栈、主要文本层级、圆角、暗色底色/文本/边框色和 notice 默认色向 Joe6 对齐。
- `settings.yaml`：浅色默认主题色改为 `#1A73E8`，暗色默认主题色改为 `#6D6969`，设置页分组强调色统一为 Joe6 蓝色。
- `src/styles/layout/base.css`：页面背景恢复 Joe6 的 #efefef 和 20px 网格纹理。
- `theme.yaml`：Joe Neo 产品版本改为 `1.0.0`。

**验收：** frozen-lockfile 安装、check、test、双次 build、主题 ZIP 检查、Halo 2.28.1 安装与页面回归通过；浅色/暗色截图与 Joe6 视觉基线逐项比对，不得出现非预期大面积差异。

### Batch 2 — 全局布局与导航

- Header、导航、下拉菜单、移动端导航、侧栏和 Footer 与 Joe6 视觉基线逐项比对。
- 保留 Joe Next 现有可访问性、键盘行为和 Swup 页面生命周期机制。
- 只调整视觉与必要交互差异，不替换 Halo Thymeleaf 运行时结构。

### Batch 3 — 首页和内容列表

- 首页 banner、推荐卡片、热门分类、文章列表、分页、加载更多与 Joe6 视觉基线比对。
- 保留现有数据来源和页面入口。
- 验证空数据、图片失败、长标题和移动端断点。

### Batch 4 — 文章页与内容阅读体验

- 文章标题、元信息、正文、目录、代码块、相关文章、上一篇/下一篇、版权和打赏区域。
- 重点验证目录滚动定位、代码复制、折叠、暗色模式和窄屏排版。
- 不恢复旧自定义文章组件兼容层。

### Batch 5 — 交互与主题设置

- 搜索、导航、主题模式、点赞、Halo 原生评论、书签、分享、标签云和主题设置。
- 验证设置保存、前台实际生效、异常数据和无插件场景。
- 不引入 Waline。

### Batch 6 — 扩展页面与媒体

- 友链、朋友圈、瞬间、相册、留言、关于页及媒体能力。
- 逐项核对 Joe6 视觉设计、Joe Next 数据实现和 Halo 插件运行时边界。
- 新增媒体能力按独立 Joe Neo 功能设计，不恢复旧标签兼容层。

## 4. 首批实现的具体差异

Phase 5 首批将 Joe6 的设计 tokens 与 Joe Next 当前实现对比后发现：

- Joe Next 当前默认浅色/暗色主题色为 `#fb6c28` / `#9999ff`，Joe6 为 `#1A73E8` / `#6D6969`。
- Joe Next 当前圆角为 6/6/6px，Joe6 为 8/4/5px。
- Joe Next 当前页面背景使用 22px 点阵，Joe6 使用 20px 双向网格。
- 字体栈不同。

这些差异已在 Batch 1 做定向适配。未批量复制 Joe6 的 180KB global.less，也未覆盖 Joe Next 页面组件样式。

## 5. 当前提交范围与待验证项

本批实际改动：

- `settings.yaml`
- `src/styles/base/tokens.css`
- `src/styles/layout/base.css`
- `theme.yaml`
- 两个 Phase 5 CI 工作流的分支触发和 checkout ref
- 项目立项书、验收标准、功能清单、源码基础决策、身份隔离文档和根 README

当前尚未声称通过：

- Phase 5 新版本号 1.0.0 的 clean build。
- 新主题色、暗色模式和背景的浏览器截图对比。
- Joe6 全页面视觉一致性。
- 后续 Batch 2–6 的功能开发。

## 6. 本阶段结束条件

- Joe6 关键页面视觉设计得到逐页验证，未经批准的偏差清零。
- 功能清单中的关键能力已实现并有测试证据。
- Halo 2.28.1 实际安装和完整回归通过。
- 桌面端和移动端视觉、交互通过。
- 性能和安全审计完成。
- Joe Neo v1.0.0 版本、安装包、文档和 Release 记录一致。

Phase 5 不修改 main、不合并、不发布，除非用户另行明确要求。