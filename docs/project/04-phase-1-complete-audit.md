# Joe Neo v1.0.0 阶段 1 完整源码审计报告

- 审计状态：**阶段 1 静态源码审计完成**
- 审计日期：2027-01-01
- 源仓库：`oceansuc/oceansuc-halo-theme-joe6`
- 源分支：`feature/remove-waline`
- 基线 Commit：`b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`
- Git Tree SHA：`e85d67dba3cff529d729e6c9c7f1940774f98639`
- 目标项目：`oceansuc/halo-theme-joe-neo`
- 源码修改：**无**
- Vite 接入：**未开始**

## 1. 审计结论摘要

本阶段已完成源码基线确认、全仓库文件资产清点、页面模板审计、核心 CSS/JS 审计、构建和发布流程审计、主题配置审计、第三方资源目录盘点、Joe3 内容元素兼容性检查、风险登记和回归测试基线建立。

当前代码具备完整的博客主题页面体系、丰富的设置项和较成熟的页面级资源加载策略，但工程化和可验证性仍有明显短板：

1. 主题标识、设置标识、静态资源路径和部分 JS 逻辑存在多处硬编码。
2. 主要 JS 仍依赖全局变量和模板加载顺序。
3. 现有构建已使用 Rolldown，而不是旧式纯手工压缩；迁移到 Vite 应以 Halo 官方插件为基础渐进验证。
4. 生成的 min JS/CSS 缺少一致性门禁，CI 自动推送存在非快进失败。
5. 当前没有自动化单元测试和浏览器回归测试。
6. Joe3 自定义元素中 `joe-pdf` 的文档承诺与当前注册代码不一致。
7. 评论解锁代码对全局 fetch 做 monkey patch，需要单独重构和回归。
8. 多个第三方资源体积较大，且逐库许可证证据不足。
9. 部分设置项与实际硬编码值存在脱节。
10. 尚无 Halo 2.28.1 实际安装和完整页面运行记录。

**结论：** 已足以作为阶段 2 技术架构设计输入。此结论不代表主题已具备 Halo 2.28.1 运行兼容性，也不代表所有 P1/P2 风险已经修复。

## 2. 审计方法和覆盖范围

审计基于固定 Git Tree SHA，而不是随时变化的默认分支：

- 读取源分支当前 HEAD 和父提交。
- 比较 main 与 feature/remove-waline 的提交差异。
- 递归读取完整 Git Tree，统计全部文件。
- 逐项检查全部 57 个 Halo HTML 模板和公共模块。
- 检查 14 个主要 LESS 源文件及 14 个 min CSS 产物。
- 检查 11 个主要 JS 源文件及 11 个 min JS 产物。
- 检查 21 个动态效果 JS 文件。
- 检查主题配置、AnnotationSetting、package、lockfile、Rolldown、Gradle、Workflow、README 和 VitePress 文档。
- 盘点全部静态资源并记录文件路径、类型、大小和 Git blob SHA。
- 对第三方资源按目录、体积和模板引用进行分类。

第三方库的压缩分发文件未逐行反向审计；其许可证和来源作为供应链风险登记。二进制图片、字体和动画以完整资产清单为准。

## 3. 基线和文件资产

### 3.1 Git 基线

| 项目 | 值 |
|---|---|
| main | `ac6b97da311aa5131e366a13bcc19fdc0346df7a` |
| feature/remove-waline | `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61` |
| feature 相对 main | ahead 9、behind 0 |
| Tree SHA | `e85d67dba3cff529d729e6c9c7f1940774f98639` |

feature/remove-waline 相对 main 有 9 个提交，主要差异集中在评论移除/原生评论调整、部分脚本和压缩产物、README 及发布 Workflow。它是当前最合理的审计基线。

### 3.2 完整资产统计

| 资产 | 数量/大小 |
|---|---:|
| Git Tree 条目 | 2,258 |
| 文件 | 2,156 |
| 目录 | 102 |
| 文件声明大小合计 | 28,097,143 bytes |
| templates/assets 文件 | 2,071 |
| HTML | 60（含第三方 viewer HTML；Halo 模板本身 57） |
| PNG | 1,350 |
| SVG | 123 |
| JS | 87（含动态效果及第三方脚本） |
| CSS | 73 |
| LESS | 35（含 cursor 样式） |
| 字体文件（TTF/WOFF/WOFF2 等） | 多种，见 CSV 清单 |

完整文件清单：

[asset-inventory.csv](./asset-inventory.csv)

CSV 包含每个文件的路径、类型、声明字节数和 Git blob SHA，可用于后续迁移前后核对。

## 4. 页面模板审计

已检查全部 57 个 Halo 模板文件。

### 4.1 页面模板

- 首页：index
- 文章：post
- 独立页面：page
- 分类目录和分类详情
- 标签目录和标签详情
- 归档
- 作者文章
- 友链
- 朋友圈/好友
- 瞬间列表和详情
- 相册
- 留言
- 404

### 4.2 公共模板模块

包括 layout、config、link、themeSettingVariable、pageMetaVariable、postMetaVariable、key_css、navbar、tail、comment、post_item、pagination、footer、aside、aside_post、blogger、actions、post_bread、post_operate、post_operate_aside、post_copyright、banner、big_banner、hot_category、latest、favorite、relate、speaker、donate、广告、social、asideWidget 等。

### 4.3 结构和风险

- 绝大多数页面通过公共 layout、navbar、footer、actions 和 tail 组装。
- 主题配置由 ThemeConfig inline script 注入，页面脚本通过全局对象读取。
- Halo 原生评论通过 `<halo:comment>` 输出。
- 文章、独立页面、瞬间和友链等部分内容通过 `th:utext` 输出 HTML；设置中的公告、自定义侧栏代码、社交图标和友链文章说明也有原始 HTML 输出入口，需明确管理权限和信任边界。
- `templates/post.html` 的 post_copyright fragment 引用中存在 `modules//macro/post_copyright` 双斜杠，需要在 Halo 环境验证模板解析。
- `config.html` 和 `themeSettingVariable.html` 使用重复的 `theme-config-getter` ID。
- 资源路径在多个模板内直接写死 `/themes/theme-Joe6`，不只存在于 theme.yaml。

## 5. CSS 审计

### 5.1 结构

主要 LESS 文件及对应压缩 CSS：

- archives
- beauty
- big-banner
- friends
- global
- index
- journals
- normalize
- photos
- post
- responsive
- style
- theme
- video

14 个 LESS 对应 14 个 min CSS。cursor 另有多份 LESS/min CSS 主题。

### 5.2 现状

- global.less 是主要全站样式文件，规模明显大于其他文件。
- responsive.less 包含多组媒体查询。
- 主题已有独立页面样式和 responsive 文件。
- Joe3 的大量 `joe_*` 样式类仍在使用，必须保留。
- 暗色模式相关变量/设置在主题模板中生成，当前暗色默认值 #6D6969 必须保留。
- 没有 Stylelint、CSS 单元测试或视觉回归测试。
- 目前只确认源文件和 min 文件数量一一对应；尚无自动化证明每次提交都与最新源文件完全同步。

## 6. JavaScript 审计

### 6.1 主要脚本

| 文件 | 职责概述 |
|---|---|
| utils.js | 通用工具和全局 Utils |
| custom.js | Joe 自定义元素 |
| common.js | 全站公共交互和 commonContext |
| index.js | 首页列表及加载更多 |
| post.js | 文章页交互、目录、评论跳转等 |
| journals.js | 瞬间/日志交互 |
| photos.js | 相册加载、筛选和布局 |
| friends.js | 朋友圈/好友页 |
| archives.js | 归档页 |
| leaving.js | 留言页 |
| beauty.js | 首页大图效果 |

这些文件均无 ES Module import/export，主要依赖全局对象和模板加载顺序。Vite 迁移应建立兼容层并分模块试点。

### 6.2 初始化和加载

- jQuery 在公共 layout 中加载。
- utils、custom、common 由 tail 公共加载。
- 页面脚本按 htmlType 条件加载。
- 轮播、TOC、Prism、Fancybox、音乐、Isotope 等依赖按页面和设置条件加载。
- 动态鼠标和背景效果通过 JS 动态加载。
- 21 个 effect JS 中存在 RAF、timer、resize/mouse 事件和全局属性操作，需加入性能及 reduced-motion 审计。

### 6.3 重点问题

- `joe-pdf` 注册被注释。
- `joe-dplayer` 仍用旧主题资源路径作分支判断。
- `joe-read-limited` 会覆盖 window.fetch，依赖特定请求参数形态，存在全局副作用。
- 多处 custom element 使用 innerHTML 和字符串拼接，需检查 URL 协议、内容信任边界和 XSS 风险。
- `common.js` 使用 localStorage/sessionStorage 和全局事件。
- 多处异步请求没有统一取消、超时、错误展示和重试策略。
- min JS 有旧 Joe6 日志和路径字样，品牌迁移必须同步更新。

## 7. 评论和 Waline 遗留

### 7.1 当前主评论入口

`templates/modules/macro/comment.html` 使用 Halo 原生 `<halo:comment>`。文章、独立页面、瞬间和友链页面按模板条件调用评论组件。

当前主要模板入口未发现继续挂载 Waline 的证据。

### 7.2 仍需注意

- `custom.js` 的评论解锁函数仍有 `commentWidgetPlugin` 命名。
- 评论解锁通过 Halo comments API 查询用户评论，再通过全局 fetch 包装捕获 POST 请求。
- `post.js` 中存在注释掉的旧评论事件处理代码。
- 评论组件目录 `templates/assets/lib/halo-comment` 约 5.48 MB、1,396 个文件；已检查的主要模板/CSS/JS 未发现明确的目录加载引用，属于疑似遗留资源，删除前仍需全仓引用复核。
- Halo 评论的 Shadow DOM、事件、身份字段和 API 版本必须在 2.28.1 实测。

## 8. Joe3 内容兼容性

当前 custom.js 注册 25 个自定义元素。完整列表见 [功能资产清单](./05-feature-inventory.md)。

重要差异：

- `joe-pdf` 文档仍有示例，但源码定义已注释。
- PDF.js 资源仍保留，约 6.47 MB。
- 其他现有元素、CSS 类和文章 DOM 结构不得因品牌更名或 Vite 迁移被破坏。
- 不应把主题标识改为 Joe Neo 与删除旧文章内容组件混为一谈。

## 9. 配置审计

### 9.1 主题配置

`theme.yaml` 当前：

- name：theme-Joe6
- displayName：Theme Joe6
- settingName：theme-Joe6-setting
- configMapName：theme-Joe6-configMap
- version：1.6.6
- requires：>=2.22.2

这些是后续 Joe Neo 品牌迁移必须一致调整的标识。旧 Joe6 配置不迁移是已确认的项目决策。

### 9.2 设置

- settings.yaml：23 个分组、289 个 FormKit 字段。
- annotation-setting.yaml：5 份 AnnotationSetting、35 个字段。
- 设置项涵盖 basic、home、theme、carousel、beauty、navbar、blogger、code_block、social、aside、post、tags、categories、archives、journals、photos、links、friends、leaving、ads、footer、custom、other。

发现 photos.enable_photos_effect 和 photos_gap 在 ThemeConfig 中被硬编码为 true/10，而不是从设置读取；photos 页面也固定使用 wow/fadeIn 类。需要后续逐项建立设置字段到模板/JS/CSS 的映射。

## 10. 构建、依赖和发布审计

### 10.1 当前工具链

- pnpm 10.26.0
- Rolldown 1.0.0-beta.58
- rollup-plugin-postcss
- Less 4.5.1
- Halo Theme Package CLI 1.0.0
- Prettier 3.7.4
- Husky 9.1.7
- lint-staged 15.5.2
- Node.js 22（CI）

`pnpm build` 执行 Rolldown 编译，再调用 theme-package 打包。

### 10.2 CI 问题

已读取 Workflow 和三次失败 job logs。失败是远端分支已前进导致 push 被拒绝，不是构建本身失败。

Workflow 只检查和提交 min JS，但 Rolldown 同时生成 min CSS。下一代构建流程应避免 CI 直接回写源分支，并在 CI 中校验全部生成产物。

### 10.3 工程遗留

- Gradle Wrapper、build.gradle、settings.gradle 保留，但当前发布 Workflow 不使用 Gradle。
- package.json 没有 test、typecheck 或完整 lint 脚本。
- 没有自动化浏览器测试工程。
- docs 使用独立 VitePress package，但没有发现文档构建 CI。
- VitePress 配置、README、SVG Logo 和文档路径均使用 Joe6 品牌。
- 第三方库许可证信息没有形成逐库清单。

## 11. 静态资源和性能审计

### 11.1 主要资源目录

| 目录 | 文件数/声明大小 |
|---|---|
| templates/assets/lib | 1,834 / 约 17.19 MB |
| templates/assets/frame | 28 / 约 5.21 MB |
| templates/assets/widget | 8 / 约 2.29 MB |
| templates/assets/font | 2 / 约 0.94 MB |
| templates/assets/cursor | 91 / 约 0.34 MB |
| templates/assets/effect | 21 / 约 0.145 MB |
| templates/assets/img | 25 / 约 0.47 MB |
| templates/assets/svg | 11 / 约 0.037 MB |

### 11.2 大型第三方目录

- PDF.js：约 6.47 MB。
- halo-comment：约 5.48 MB。
- KaTeX：约 2.28 MB。
- Font Awesome：约 1.03 MB。
- Prism：约 0.52 MB。

这些是仓库文件声明大小，不等于首屏下载量。后续必须通过资源引用图和浏览器 Network 测量决定拆分、延迟加载或删除。

### 11.3 外部依赖

已识别 Iconfont CDN、Jinrishici、Seniverse、Hitokoto、音乐平台、视频 iframe 等外部服务。需后续检查可用性、隐私、CSP、超时和降级体验。

## 12. 测试基线

GitHub Actions run 52987282594 已证明依赖安装、构建、主题包生成、ZIP 完整性检查和 artifact 上传成功。

这不等于 Halo 安装通过。当前没有 Halo 2.28.1 真实安装、页面交互、移动端或性能测试证据。

完整测试矩阵见 [回归测试基线](./07-regression-test-baseline.md)。

## 13. 风险和模块依赖

- 风险登记： [06-risk-register.md](./06-risk-register.md)
- 功能资产： [05-feature-inventory.md](./05-feature-inventory.md)
- 模块依赖图： [08-module-dependency-map.md](./08-module-dependency-map.md)
- 文件资产： [asset-inventory.csv](./asset-inventory.csv)

P1 风险包括品牌/路径耦合、joe-pdf 兼容性、Halo 2.28.1 未实测、CI 生成物推送问题、min CSS/JS 一致性、缺少自动化测试和条件性 HTML 注入风险。

## 14. 阶段 1 验收结果

| 验收项目 | 结果 |
|---|---|
| 唯一源码仓库和 Commit 基线 | PASS |
| 完整文件资产清单 | PASS |
| 全部 57 个 Halo 模板静态审计 | PASS |
| 主要 LESS/CSS 审计 | PASS |
| 主要 JS/min JS 审计 | PASS |
| 21 个动态效果脚本盘点 | PASS |
| 静态资源及第三方库盘点 | PASS（许可证风险另行登记） |
| theme.yaml/settings/annotation-setting 审计 | PASS |
| 构建、依赖和 Workflow 审计 | PASS |
| 品牌和 Waline 遗留检查 | PASS（评论解锁旧命名仍登记） |
| Joe3 内容组件兼容性清单 | PASS（joe-pdf 缺口已登记） |
| Halo 2.28.1 兼容性风险清单 | PASS（运行测试留待后续） |
| 功能资产清单 | PASS |
| 风险清单 | PASS |
| 模块依赖图 | PASS |
| 回归测试基线 | PASS |

### 阶段结论

**阶段 1：源码审计通过。**

通过含义：源码资产和主要架构已完成静态盘点，已识别的问题、风险和未执行测试均有明确记录，可以进入阶段 2 技术架构设计。

通过不代表风险已修复。任何源码修改仍需按模块任务执行，并遵循项目验收门禁。

## 15. 下一阶段建议

进入阶段 2：技术架构设计评审，重点完成：

1. Halo 官方 Vite 插件与 Joe Neo 当前 Thymeleaf 模板的适配验证。
2. Vite 多页面入口、资源 URL 和 theme-package 输出方案。
3. 旧全局脚本向模块化迁移的兼容层设计。
4. CSS/LESS 渐进迁移和生成物策略。
5. 第三方资源加载和许可证治理。
6. 评论模块、Joe3 内容元素和设置字段的兼容设计。
7. Vitest/Playwright 与 CI 发布门禁设计。
8. 性能基线和优化测量方案。

**阶段 2 评审通过之前，不开始大规模 Vite 迁移或功能重构。**
