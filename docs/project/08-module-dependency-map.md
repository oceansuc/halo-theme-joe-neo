# Joe Neo v1.0.0 模块依赖关系图（阶段 1）

> 这是基于当前模板引用和资源加载顺序整理的逻辑依赖图。并非所有第三方库的运行时依赖都已通过浏览器网络跟踪验证。

## 1. 页面模板到公共布局

```mermaid
flowchart TD
  P[页面模板] --> L[modules/layout.html]
  P --> N[macro/navbar.html]
  P --> A[common/aside.html]
  P --> F[common/footer.html]
  P --> AC[common/actions.html]
  P --> T[macro/tail.html]
  L --> C[modules/config.html]
  L --> CSS[modules/link.html]
  C --> TV[themeSettingVariable.html]
  C --> PM[postMetaVariable.html / pageMetaVariable.html]
  CSS --> TV
  CSS --> KM[key_css.html]
  P --> M[macro 组件]
  M --> PAG[common/pagination.html]
  M --> PI[macro/post_item.html]
  M --> CM[macro/comment.html]
  CM --> HC[Halo halo:comment]
```

## 2. JavaScript 加载顺序

```mermaid
flowchart TD
  JQ[jQuery 3.5.1] --> U[utils.min.js]
  U --> CU[custom.min.js]
  CU --> CO[common.min.js]
  CO --> PG[页面级脚本]
  PG --> IDX[index.min.js]
  PG --> POST[post.min.js]
  PG --> ARC[archives.min.js]
  PG --> JOUR[journals.min.js]
  PG --> FRIENDS[friends.min.js]
  PG --> PHOTOS[photos.min.js]
  PG --> LEAVE[leaving.min.js]
  PG --> BEAUTY[beauty.min.js]
  CU --> CE[Joe 自定义元素]
  CO --> INIT[全局交互初始化]
  POST --> COMMENT[Halo 评论交互]
```

### 隐式依赖

- 主要脚本没有 ES Module import/export。
- `utils.js` 导出 `window.Utils`。
- `common.js` 导出 `window.commonContext`。
- `custom.js` 注册自定义元素，并依赖 `ThemeConfig`。
- 页面脚本依赖 jQuery、ThemeConfig、Utils 或公共全局对象。
- 目前脚本先后顺序由模板标签保证，而不是由模块图/打包器依赖保证。

Vite 迁移必须先把这些隐式依赖转为显式依赖或受控兼容层，再逐步迁移，不能直接改变脚本加载顺序。

## 3. CSS 加载关系

- 公共：normalize、Font Awesome、Iconfont、theme、global、responsive、beauty。
- 首页：index。
- 文章：post、Prism、Fancybox。
- 日志：journals、Prism、Fancybox。
- 友链：friends。
- 归档：archives。
- 相册：photos。
- 鼠标样式：按设置加载 cursor skin。
- 轮播：按首页和轮播设置加载 Swiper。

## 4. 第三方资源加载关系

| 功能 | 依赖/资源 | 加载方式 |
|---|---|---|
| 基础交互 | jQuery、Utils、Qmsg、Clipboard | 公共加载 |
| 图片 | Lazysizes | 公共加载 |
| 首页轮播 | Swiper | 条件加载 |
| 文章目录 | Tocbot | 文章页且启用 TOC |
| 代码高亮 | Prism | 文章/日志/独立页 |
| 灯箱 | Fancybox | 文章/日志/独立页 |
| 音乐 | APlayer、Meting | 侧栏音乐模块启用时 |
| 相册布局 | Isotope | 相册页 |
| 留言拖动 | Draggabilly | 独立页脚本区 |
| 动画 | WOW.js、Animate.css | 按页面/功能条件 |
| 调试 | VConsole | 调试设置开启 |
| 3D 标签云 | 3dtag | JS 动态加载 |
| 鼠标/背景特效 | effect/cursor、effect/backdrop | 按设置动态加载 |
| 天气 | Seniverse 外部脚本 | 天气设置开启时 |
| 一言/诗词 | Hitokoto/Jinrishici 外部服务 | 相关组件启用时 |

## 5. 架构改造建议

1. 保留 Halo Thymeleaf 页面组装方式。
2. 先将公共初始化和页面入口拆清楚，再接入 Vite。
3. 采用页面级 entry，不将所有页面功能打入一个入口。
4. 为 ThemeConfig、Utils、Qmsg 等旧全局依赖建立过渡 adapter。
5. 让每个页面只加载自身必需资源。
6. 将第三方依赖拆为静态资源、按需加载模块和 Halo 插件提供能力三类。
7. 建立模块初始化幂等性和错误隔离机制。
