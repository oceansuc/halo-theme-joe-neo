# Joe Neo v1.0.0 功能资产清单（阶段 1 审计）

> 来源：Joe6 `feature/remove-waline` 分支，Commit `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`。本清单是 Joe6 产品功能与视觉设计参考目录，不代表 Joe Neo 当前已实现或每项功能已在 Halo 2.28.1 验证。Joe Neo 以 Joe Next 工程源码为基础逐项实现；不整体搬运 Joe6 源码，不恢复旧 Joe3/Joe6 自定义组件兼容层。

## 1. 页面类型

| 页面 | 模板 | 页面资源/脚本 |
|---|---|---|
| 首页 | `templates/index.html` | index CSS/JS、轮播、首页加载 |
| 文章 | `templates/post.html` | post CSS/JS、代码高亮、目录 |
| 独立页面 | `templates/page.html` | sheet 页面脚本 |
| 归档 | `templates/archives.html` | archives CSS/JS |
| 作者文章 | `templates/author.html` | 公共列表/分页 |
| 分类目录 | `templates/categories.html` | 公共列表/侧栏 |
| 分类详情 | `templates/category.html` | 公共文章列表/分页 |
| 标签目录 | `templates/tags.html` | 公共列表/侧栏 |
| 标签详情 | `templates/tag.html` | 公共文章列表/分页 |
| 友链 | `templates/links.html`、`templates/page_links.html` | 友链数据、分组、评论 |
| 朋友圈/好友 | `templates/friends.html` | friends CSS/JS |
| 瞬间列表 | `templates/moments.html` | journals CSS/JS |
| 瞬间详情 | `templates/moment.html` | journals CSS/JS、评论 |
| 相册 | `templates/photos.html` | photos CSS/JS、Isotope |
| 留言页 | `templates/page_leaving.html` | 留言内容与评论 |
| 404 | `templates/error/404.html` | 公共配置 |
| 通用布局 | `templates/layout.html`、`templates/modules/layout.html` | 页面 head/body 组装 |

## 2. 设置分组

`settings.yaml` 共 23 个分组、289 个 FormKit 字段（290 个 name 项包含顶层 setting ID）：

1. basic：基础配置
2. home：首页
3. theme：主题外观
4. carousel：轮播图
5. beauty：美化
6. navbar：导航
7. blogger：博主信息
8. code_block：代码块
9. social：社交
10. aside：侧边栏
11. post：文章
12. tags：标签
13. categories：分类
14. archives：归档
15. journals：日志/瞬间
16. photos：相册
17. links：友链
18. friends：朋友圈
19. leaving：留言
20. ads：广告
21. footer：页脚
22. custom：自定义
23. other：其他

`annotation-setting.yaml` 包含 5 份 AnnotationSetting、35 个 FormKit 字段，覆盖文章、独立页面、菜单项、链接分组和链接。

## 3. 公共功能模块

- 公共布局、导航栏、搜索入口、页脚、分页、侧栏。
- 博主信息、头像、社交链接、天气、一言/诗词。
- 轮播图、首页大图、热门分类、文章列表和加载更多。
- 主题模式、固定导航、滚动条、鼠标样式、背景动画。
- 代码块标题、复制、行号、折叠和高亮。
- 文章元信息、目录、进度条、相关文章、点赞、分享、版权和打赏。
- 评论通过 Halo 原生 `<halo:comment>` 模板组件输出。
- 标签云、分类云、最新/热门文章、最新评论、音乐播放器和广告。
- 友链、朋友圈、瞬间、相册和留言页。
- 全局链接跳转策略、懒加载和图片加载失败兜底。
- 主题设置控制、文章/页面 AnnotationSetting。

## 4. 自定义文章内容元素

`templates/assets/js/custom.js` 当前注册 25 个自定义元素：

`joe-mtitle`, `joe-mp3`, `joe-music`, `joe-mlist`, `joe-abtn`, `joe-anote`, `joe-dotted`, `joe-cloud`, `joe-read-limited`, `joe-card-default`, `joe-message`, `joe-progress`, `joe-callout`, `joe-card-describe`, `joe-card-list`, `joe-alert`, `joe-timeline`, `joe-collapse`, `joe-dplayer`, `joe-bilibili`, `joe-raw-content`, `joe-tabs`, `joe-gird`, `joe-copy`, `joe-copy-icon`.

### 兼容性重要发现

- `joe-pdf` 在 `custom.js` 的注册代码被注释，但 `docs/docs/theme-style/custom-labels.md` 仍展示该标签用法，PDF.js 资源也仍存在。
- 因此不能宣称当前 `joe-pdf` 已正常工作。Joe Neo 不恢复旧组件兼容层；如需 PDF 能力，应作为独立的新功能评估，不沿用旧标签兼容承诺。
- 该清单中的自定义标签仅作为历史内容形态参考，不构成 Joe Neo 旧组件兼容要求；新功能须按 Joe Neo 架构独立设计和实现。
- `joe-dplayer` 组件内部仍以 `/themes/theme-Joe6` 作为资源路径分支判断条件，品牌资源路径调整时必须同步设计。

## 5. 主要第三方库

`templates/assets/lib/` 共 1,834 个文件，声明大小约 17.19 MB。已从模板加载路径和代码引用中识别出：

- jQuery 3.5.1
- NProgress
- Font Awesome
- 多套 Iconfont 外链
- Lazysizes
- Qmsg
- Clipboard
- Marked
- Swiper
- Tocbot
- Vue 2.6.10
- Fancybox
- APlayer / Meting
- jQuery QRCode
- Isotope / Masonry
- Prism
- Draggabilly
- VConsole（调试开关）
- WOW.js / Animate.css
- 3D Tag Cloud（动态脚本加载）
- DPlayer/HLS
- PDF.js（当前 PDF 自定义元素注册代码已注释）

资源目录还包括 halo-comment emoji 资源、KaTeX、PDF.js、字体、头像框、widget 和图片资源。需进一步按实际引用、加载条件和许可证逐项确认，不应仅凭目录存在就认定运行时使用。

## 6. 现有加载策略

- CSS 由 `templates/modules/link.html` 统一装配，按页面类型加载对应样式。
- JS 由 `templates/modules/macro/tail.html` 统一装配。
- 公共 JS 包括 utils、custom、common；首页、文章、归档、日志、好友、相册、留言和大图分别加载页面脚本。
- 轮播、目录、代码高亮、音乐、相册布局等第三方依赖按条件加载。
- 仍有公共脚本和样式较大、部分动画资源按配置动态加载等性能优化空间。

## 7. 现有工程能力

- pnpm 10.26.0 锁定依赖。
- Rolldown 编译 11 个根目录 JS 文件和 14 个 LESS 文件。
- 生成 11 个 min JS 和 14 个 min CSS。
- Halo Theme Package CLI 打包。
- GitHub Actions 执行依赖安装、构建、打包、ZIP 完整性检查和 artifact 上传。
- Prettier、Husky、lint-staged 存在，但没有独立的 test、typecheck、lint 全量脚本。
- 未发现 Vitest、Jest、Playwright、Cypress 或浏览器回归测试工程。
- Gradle Wrapper 和 build.gradle 仍留在仓库，但当前发布 Workflow 不使用 Gradle。

## 8. 当前不具备的验收证据

静态代码盘点不能替代以下真实测试：

- Halo 2.28.1 实际安装、启用和设置保存。
- 各页面真实数据渲染。
- Halo 原生评论的登录、提交、跳转和解锁回归。
- 搜索插件实际集成。
- 主题设置每项行为的逐项验证。
- 移动端/桌面端视觉和交互测试。
- Lighthouse、Web Vitals 和浏览器 Network 性能数据。

以上列入后续阶段测试计划，不得在阶段 1 误标为已通过。
