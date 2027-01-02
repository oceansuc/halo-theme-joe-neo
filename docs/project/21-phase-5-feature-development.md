# Phase 5 — Joe Neo v1.0.0 功能开发与 Joe6 视觉基准

- 开发分支：`phase-5/feature-development`
- 产品版本：`1.0.0`
- 工程源码：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 视觉设计基准：`oceansuc/oceansuc-halo-theme-joe6@b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`
- 目标 Halo：2.28.1
- 状态：Batch 1 已通过 CI 与 Halo 2.28.1 运行回归；Batch 2 导航可访问性、桌面 Header/侧栏首轮对齐已通过 Validation。移动端抽屉 CSS 参数已逐项核对与 Joe6 一致并补充自动化基线；Footer 保留 Neo 扩展信息，结构与 Joe6 单层 Footer 的差异待截图评估。完整截图回归仍未完成。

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

## 7. Batch 2 首轮验证与视觉对照记录

### 7.1 自动化验证

- 早期导航功能验证：Validation `#53108952575`、Halo Runtime `#53108952561` 均成功。
- 最近一轮完整验证：Validation `#53112815255`（提交 `ae183eda`）成功；依赖安装、类型检查、111 项测试、两次独立 clean build、产物比较与安装包检查全部通过。
- Halo 2.28.1 Runtime：`#53112803585`（提交 `762eac69`）成功；主题安装、Halo 启动、页面回归和截图采集通过。
- 本轮曾因 `Navbar.astro` 的 Thymeleaf fallback 仍为 `islands`，导致设置默认值一致性测试失败；已将 fallback 同步为 `classic`，并由后续 Validation / Runtime 验证通过。

#### Header 默认样式决策

- 新安装默认使用 Joe6「经典」通栏导航；设置页仍保留 Neo「阅读条」样式作为可选项。
- 该默认值只影响新安装或未显式设置导航样式的站点；已有站点保存的 `navbar.style` 不会被迁移或覆盖。
- 搜索、明暗切换、音乐、控制中心与登录入口保留在同一右侧工具组，工具按钮间距统一为 4px；经典样式保留 Joe6 登录入口的独立留白。
- 阅读条样式的玻璃胶囊、居中导航、阅读进度与章节切换功能不删除、不重写。

### 7.2 Joe6 对照后已调整

- 桌面主导航：恢复 Joe6 的 16px / 600 字重、8px 水平内边距、10px 项间距。
- 当前导航指示条：恢复 Joe6 底边横向短条几何（左右各 6px，底部对齐，顶部圆角）。
- 下拉菜单入口文字：恢复 Joe6 的 16px / 600 字重；保留 Joe Neo 独立按钮形式的可访问下拉开关。
- 侧栏卡片：宽度保持 Joe6 的 280px；标题恢复 16px、45px 高度、15px 水平内边距；内容区恢复 15px padding。
- 新增 `tests/upstream-joe-next/joe6-shell-visual-baseline.test.ts` 锁定以上关键视觉参数。

### 7.3 本轮继续核对

- 移动端抽屉 CSS 已与 Joe6 的 `global.less` 逐项核对：78% 宽度、480px 最大宽度、135px/15px 包裹内边距、150px 封面、资料卡 15px 间距和 padding、统计卡 10px 15px padding、菜单卡 10px 15px padding 均一致；因此本轮不重复改写已匹配的样式。
- 新增自动化测试锁定上述移动端抽屉尺寸，并确认 Footer 的运行信息、导航和底栏扩展结构及窄屏堆叠仍保留。
- Footer 的结构与 Joe6 单层布局不同，是 Neo 新增信息架构；本轮已将展示层上下留白收紧为 24px/20px、运行天数数字由 40px 调整为 32px、链接分组间距收紧为 12px/36px，移动端上下留白调整为 22px/18px。扩展信息全部保留，实际截图效果仍待验证。

#### 本轮截图核对结果

- 从 Halo 2.28.1 Runtime artifact 检查桌面 `home.png` 与移动端 `home-mobile.png`：默认已渲染为 Joe6 经典通栏 Header；桌面主导航靠左排列，工具区靠右，移动端显示左侧菜单按钮和右侧搜索按钮。
- 当前截图确认默认样式切换生效，但尚未取得 Joe6 同一数据、同一视口的截图，因此不将其表述为像素级一致。
- 「阅读条」样式仍保留在设置页，现有显式保存为 `islands` 的站点配置不会被覆盖；默认值只影响新安装或未配置该项的站点。

### 7.4 仍待完成的视觉核对

- 移动端抽屉：当前保留 Joe6 的博主封面、资料卡、统计卡、菜单卡结构；仍需检查真实视口下抽屉宽度、封面裁切、卡片间距、菜单展开状态和滚动行为。
- Footer：Joe Neo 保留扩展展示层 + 底栏结构（运行天数、纪念进度、统计、链接分组、版权/备案/云服务信息），并已收紧垂直留白、数字字号和分组间距；仍需桌面/移动端截图确认密度与换行。
- Header 桌面布局：主导航字体、active indicator、Header 阴影、一级下拉阴影和三级子菜单阴影已按 Joe6 对齐；容器宽度、工具区间距、下拉菜单实际定位与浏览器交互仍需截图回归。三级菜单 `:focus-within`、ArrowDown、Escape 和 focusout 已加入自动化覆盖。
- 本轮尚未取得 Joe6 与 Joe Neo 同尺寸、同数据、同明暗模式的浏览器截图，因此不声称视觉还原完成。


#### 本轮补充（桌面导航）

- 桌面 Header、一级下拉和二级子菜单阴影已恢复 Joe6 对应值；三级菜单保留 Neo 的 `:focus-within` 键盘展开能力，并补充 ArrowDown/Escape/focusout 自动化覆盖。
- Footer 保留运行信息、纪念进度、统计和链接分组，但将展示层垂直留白、运行天数数字和分组间距收紧，降低相对 Joe6 单层 Footer 的视觉膨胀；移动端信息仍分层堆叠，不删除扩展内容。

### 7.5 Batch 2 桌面侧栏与完整运行回归（2027-01-01）

- 对照 Joe6 的 `.joe_aside__item-title` 实现，补回标题底部分隔线：`1px solid var(--border-base)`。Joe6 标题栏原有分隔线，Neo 首轮样式缺失；本次只恢复该视觉细节，不改侧栏卡片内容或结构。
- 新增侧栏视觉基线断言，锁定 280px 宽度、标题栏分隔线和 15px 内容区 padding。
- Halo Runtime 新增 `aside-desktop.png` 独立截图，并记录侧栏宽度、卡片数、标题数及横向溢出数据。
- 实际运行结果：侧栏宽度 280px、scrollWidth/clientWidth 均为 280px；渲染 3 张卡片，其中 2 张带标题；未发生横向溢出。截图中博主卡、最新文章卡和标签云卡正常显示，标题分隔线可见。
- 最新提交 `430b6e4a67f7e18417c4bb529d4ec2b45d2d5a9e` 验证结果：Validation `#53125486349` success；Halo Runtime `#53125486375` success。Runtime artifact `18395528540` 已检查。
- Runtime 继续覆盖 18 个正常页面路由（HTTP 200）及预期缺失路由（HTTP 404）；主题资源失败、同源 HTTP 失败和页面异常均为 0。搜索、书签、点赞和评论业务断言通过；点赞请求仍记录到既有浏览器生命周期 `net::ERR_ABORTED`，但服务端响应 HTTP 200 且业务断言成功。
- Footer 截图：桌面宽度 1432px，scrollWidth/clientWidth 均为 1432px；移动端宽度 382px，scrollWidth/clientWidth 均为 382px；扩展内容可见，无横向溢出。Header 一级和嵌套下拉截图也已生成并检查。

**Batch 2 状态：** 导航键盘/ARIA 回归、Header 桌面下拉截图、移动端抽屉基线、侧栏截图与尺寸检查、Footer 桌面/移动端截图及完整 Halo Runtime 均已通过。该批次的工程回归项可验收；但尚未取得 Joe6 与 Neo 在相同数据、视口和主题模式下的成对截图，因此不宣称像素级视觉一致。后续若取得可复现的 Joe6 参考运行环境，再补充逐像素或并排对照；当前进入 Batch 3 时保留这一视觉差异风险记录。

### 7.6 Batch 3 首页、推荐卡片与文章列表回归（2027-01-01）

- 修正首页 banner 响应式断点，使其与 Joe6 对照值一致：基础宽屏 400px；视口不大于 1200px 为 360px、不大于 1130px 为 350px、不大于 992px 为 340px、不大于 768px 为 300px、不大于 500px 为 220px。修复过程中 Runtime 首次发现 1180px 仍使用 400px，根因是媒体查询选择器 specificity 低于基础选择器；已将媒体查询选择器提升至相同 specificity，并由后续 Runtime 实测通过。
- 精选推荐卡片圆角改为 Joe6 内层 4px；自动化基线同时覆盖卡片图片 hover、标题尺寸和列表样式。
- 首页文章列表标题和摘要保持两行截断；窄屏按断点隐藏摘要并收紧卡片内边距，避免长标题撑破卡片。
- 加载更多现在先检查 fetch response.ok；HTTP 错误进入既有失败处理，显示可重试提示并在 finally 中解除 loading 状态。
- 增加分页结构与状态断言（导航无障碍标签、页码范围、当前页 aria-current、首尾禁用状态及样式），以及空列表、图片加载失败回退和防止重复 fallback 的测试。
- Halo Runtime 使用真实浏览器视口执行首页 fixture：1440/1180/1100/980/700/390px 六档分别测得轮播高度 400/360/350/340/300/220px；桌面精选推荐 4 列、移动端 2 列；长标题 line-clamp 为 2 且 overflow hidden；空列表状态通过；故意失败的图片已切换至默认缩略图。
- 最新有效验证提交为 48f15f5e2220e0d886c066876aae5b6886ad7c57：Validation #53155335523 success，Halo Runtime #53155335452 success；分页断言修复提交 90071c3b9bb2 的 Validation #53155269740 success。Runtime artifact 18407744484 已上传，首页断点与异常场景的实际测量记录见 Runtime job log 的 Homepage regression passed。
- Halo Runtime 全流程继续通过：Halo 2.28.1 主题安装和页面回归成功；18 个正常页面路由 HTTP 200、预期缺失路由 HTTP 404；themeAssetFailures、sameOriginHttpFailures、pageErrors 均为空。既有点赞请求记录 net::ERR_ABORTED，但服务端响应 HTTP 200，点赞业务断言通过，不属于本批首页回归失败。

**Batch 3 状态：** 首页响应式断点、推荐卡片列数、文章长标题截断、空列表、图片失败回退及分页/加载更多错误处理的工程回归均已通过。此验收不等同于 Joe6 与 Neo 的像素级一致性验收；仍需在同数据、同视口和同主题模式下取得成对截图，才能确认细节视觉差异。
### 7.7 Batch 4 文章页与阅读体验（进行中，2027-01-01）

本批按「文章头部与正文 → 目录/阅读进度 → 文末操作与相关文章 → 评论和明暗/窄屏回归」分段推进，不改变 Halo 原生文章内容结构。

#### 已完成首轮实现

- 正文媒体：将文章正文 iframe 选择器从直接子元素扩展到嵌套内容，并为 iframe/video 设置宽度自适应；768px 以下解除 700px 桌面最小宽度，避免移动端横向溢出。
- 沉浸头图元信息：复制版权模板所用的文章标题和作者变量现在同时兼容经典标题栏与沉浸头图，不再在沉浸样式下回退到整个 document.title 或空作者。
- 移动端目录抽屉：新增 dialog/aria-modal/aria-label 语义和稳定 ID；触发按钮关联 aria-controls/aria-expanded；打开时将焦点移入抽屉，Escape 可关闭，关闭后恢复触发按钮焦点。
- 新增文章布局单元测试，覆盖嵌套媒体、阅读宽度约束和沉浸头图复制元信息；导航测试补充目录抽屉可访问性与 Escape 关闭断言。
- Halo Runtime 增加真实文章内容 fixture（标题层级、长链接、表格、代码块），以及桌面/移动端 iframe、video 尺寸检查和文章目录运行回归。

#### 首轮运行证据与待验收

- 首次媒体 Runtime 已实测桌面 iframe/video 宽度 760px；390px 视口下二者均为 358px，文章容器 scrollWidth/clientWidth 均为 358px，无文章卡片横向溢出。
- 旧 Runtime 因文章测试将视口留在移动端，后续既有搜索交互测试误判搜索按钮隐藏；已在交互回归前恢复桌面视口，重新运行验证。
- 当前仍需等待最新分支的 Validation 与 Halo Runtime 完成，并检查 post-reading-desktop.png、post-reading-mobile.png 以及 TOC 键盘行为；未提前宣布 Batch 4 验收通过。
#### 首轮 Halo Runtime 结果（2027-01-01）

- Validation `#53157629959` success；Halo Runtime `#53157629878` success，artifact `18408793860`。
- Runtime report 确认 Halo 2.28.1，18 个正常路由均 HTTP 200、预期缺失路由 HTTP 404；themeAssetFailures、sameOriginHttpFailures、pageErrors 均为空。
- 文章媒体：桌面 iframe/video 各 760px，min-width 700px；390px 视口各 358px，min-width 0px；文章 scrollWidth/clientWidth 均为 358px。
- 目录：桌面/移动端目录数据均生成，移动端目录链接 2 项；抽屉展开、Escape 关闭和 aria-expanded 状态通过。
- 已检查 desktop/mobile 文章截图：沉浸头图标题与摘要可换行，文章卡片、正文、版权、上一篇/下一篇、相关文章和评论区均正常；移动端没有文章容器横向溢出。
- 后续补充 Mermaid 暗色背景从固定浅色改为主题 token `--fill-base`，并增加运行时明暗切换检查；该检查已加入后续 CI，尚待最终结果。
- 明暗模式进一步核对：Runtime `#53157930054` success，artifact `18409291468`；Mermaid 背景浅色实测 `rgb(242, 246, 252)`，暗色实测 `rgb(48, 48, 48)`，切换有效。
- 检查暗色截图时发现 Halo Shiki 代码块使用独立 Shadow DOM，直接覆盖文章 `pre` 样式不能改变实际渲染层。已新增 `initCodeTheme()`，把 Joe Neo 的 `data-mode` 同步为 Shiki 插件监听的 `data-color-scheme`，由插件切换其内置 light/dark theme；Runtime 改为测量实际显示的 Shiki `pre`，等待插件完成主题切换。Runtime `#53159880935` 已成功验证 Shiki 内置 dark theme 切换。
- 文末交互继续补充：打赏按钮初始化时明确 `aria-expanded=false`，Enter/Space 可切换、Escape 可关闭；新增单元测试覆盖打赏键盘状态、上一篇/下一篇边界文案、相关文章不重复当前文章且最多 4 项、版权归属和许可协议 fallback。
- Validation `#53158254461`（文章媒体/目录/明暗模式代码块断言）success；Validation `#53158267002`（文章交互、版权和相关文章测试）success；后续打赏可访问性修改的 Validation `#53158426130` success。
#### Shiki 暗色模式集成与最终回归（2027-01-01）

- Halo Shiki 插件的代码块使用 Shadow DOM，且只监听根节点 `data-color-scheme`/dark class，不识别 Joe Neo 的 `data-mode`。现由文章入口 `initCodeTheme()` 将 `data-mode` 同步为 `data-color-scheme`，让插件自身切换已配置的 light/dark Shiki theme；不直接改写 Shadow DOM 内部主题。
- 首轮探测曾错误测量隐藏的 slotted fallback `pre`，现已改为测量实际显示的 `shiki-code-simple-variant pre`，确认代码块确实切换到 Shiki dark theme。
- 最新 Validation `#53159894186` success；Halo Runtime `#53159880935` success；artifact `18410190772`。
- 实测浅色代码背景 `rgb(255, 255, 255)`，暗色代码背景 `rgb(36, 41, 46)`；Shiki variant 的 color-scheme 为 dark。Mermaid 暗色背景为 `rgb(48, 48, 48)`。
- 文章媒体、目录、移动端溢出和暗色代码块均通过；Runtime 全流程的 Halo 安装、页面路由、搜索、书签、点赞、评论回归也通过。已检查桌面、移动端和暗色文章截图，代码块暗色样式现已正常。
#### 长标题、宽表格和 Shiki 实际渲染结果

- Runtime `#53160259179` 的首页文章 fixture 扩展为 6 列宽表格，并注入超长文章标题。长标题在 820px 标题容器内 scrollWidth/clientWidth 均为 820px，无水平溢出；手机端表格 scrollWidth 612px、clientWidth 358px，overflow-x 为 auto，整页 scrollWidth 382px，没有被表格撑宽。
- Shiki 代码块最终确认由插件自动切换：浅色背景 `rgb(255, 255, 255)`，暗色背景 `rgb(36, 41, 46)`；variant 的 color-scheme 与 theme variables 均更新为 dark。无需直接操作 Shadow DOM，`data-mode` 到 `data-color-scheme` 的同步桥接生效。
- Runtime 日志还确认桌面 iframe/video 760px、手机端 358px；Mermaid 浅色/暗色背景分别为 `rgb(242, 246, 252)` / `rgb(48, 48, 48)`；移动端目录 2 个链接、键盘关闭通过。
- 文章阅读进度条滚动到底部/返回顶部断言已由 Validation `#53160635031` 和 Halo Runtime `#53160635026` 验证通过。
#### 文章进度条、长标题与窄屏表格最终验收（2027-01-01）

- Validation `#53160635031` success；Halo Runtime `#53160635026` success；artifact `18410595534`。
- 文章阅读进度条滚动到底部实测 100%，回到顶部后归零断言通过。
- 超长标题在 820px 容器中 scrollWidth/clientWidth 均为 820px，无水平溢出；窄屏宽表格 612px 内容宽度在 358px 容器内横向滚动，整页宽度 382px，没有页面级横向溢出。
- 桌面/手机媒体宽度、目录键盘交互、Shiki 明暗主题、Mermaid 明暗背景、文章标题、上一篇/下一篇、相关文章和评论回归均通过。
- 本阶段文章页首轮工程回归可验收；后续继续检查复制/分享/打赏等操作细节与 Joe6 同尺寸截图差异，不把工程回归通过表述为像素级视觉完全一致。
#### 版权复制与阅读进度交互回归（2027-01-01）

- Validation `#53160997059` success；Halo Runtime `#53160997064` success；artifact `18410826117`。
- 在 Halo Runtime fixture 中启用复制附加版权信息，选中正文并触发 copy 事件，确认复制被拦截并附加正确的文章标题 `Joe Neo Halo 2.28.1 Smoke Post`、作者 `Administrator` 和当前文章 URL；沉浸头图的标题/作者变量均正确解析。
- 阅读进度条滚动到底部达到 100%，返回顶部归零断言通过；长标题、窄屏宽表格、嵌入媒体、Shiki/ Mermaid 暗色、移动目录均通过。
- Batch 4 当前已覆盖文章头部/元信息、正文排版、表格与代码、嵌入媒体、目录、进度条、复制版权、上一篇/下一篇、相关文章和评论区域。下一段继续检查分享与打赏操作、代码复制按钮以及更多真实内容边界。
#### 分享、代码复制与打赏交互验收（2027-01-01）

- Validation `#53162784937` success；Halo Runtime `#53162784957` success；artifact `18410174119`。
- 文章分享菜单展开后点击模板链接，剪贴板内容正确包含文章标题、作者和当前 URL；Shiki 代码块复制按钮成功复制完整代码内容。
- 打赏按钮初始 `aria-expanded=false`；Enter 展开后变为 true，Escape 关闭并恢复 false；两张二维码均渲染。390px 手机视口下打赏弹层 left=24px、right=358px、width=334px，没有超出视口。
- 版权复制附加内容、分享模板、Shiki 代码复制、桌面/移动打赏键盘状态均已纳入 Halo Runtime；Batch 4 的复制、分享和打赏交互首轮回归通过。
#### 分享链接与代码复制最终运行回归（2027-01-01）

- Validation `#53163177243` success；Halo Runtime `#53163177277` success；artifact `18411750125`。
- 文章操作栏的复制链接按钮实际写入当前文章 URL；Shiki 代码块复制按钮实际写入完整代码文本。文章分享列表的模板字段与 `initShare()` 的模板解析另由静态测试覆盖。
- 打赏键盘展开/关闭与双二维码渲染通过；手机端弹层 334px 宽，位于 390px 视口内。
- Batch 4 当前已验证复制版权、复制链接、代码复制、打赏、阅读进度、目录、长标题、表格、媒体、明暗代码主题、上一篇/下一篇、相关文章和 Halo 评论。
#### Joe6 经典文章头部默认值对齐（2027-01-01）

- 对照 Joe6 `templates/post.html`，文章标题与作者/日期信息应位于正文卡片内。Joe Neo 原默认 `post.header_style=immersive` 与该基线不同；现将 `settings.yaml`、`setting-defaults.ts`、`PostHero.astro`、`ArticleBody.astro` 和 `src/pages/post.astro` 的未配置 fallback 统一改为 `classic`。
- 沉浸头图仍保留为设置页可选项；仅改变新安装/未配置站点的默认值，已有站点显式保存的 `post.header_style=immersive` 不会被迁移覆盖。
- Halo Runtime fixture 显式使用 classic 并验证 `.joe_detail__title` 可见、沉浸头图不渲染；标题、作者、日期、版权复制、分享模板、打赏、代码复制等文章交互仍通过。
- Validation `#53164354943` success；Halo Runtime `#53164354970` success；artifact `18412330498`。同时复验首页图片失败回退、六档轮播断点、文章阅读进度、表格/媒体溢出等已有场景。
#### Batch 4 当前状态

**首轮工程回归已通过，Batch 4 仍在进行中。** 已覆盖经典文章头部默认值、沉浸头图可选项保留、文章正文宽度、超长标题、窄屏表格、iframe/video、Shiki 复制与明暗主题、Mermaid、目录、阅读进度、版权复制、分享链接、打赏、上一篇/下一篇、相关文章和 Halo 评论。

尚待本批最终验收：在相同文章数据、视口和主题模式下对照 Joe6 与 Joe Neo 的标题/元信息、正文段落/标题间距、目录、操作栏、版权区、上一篇/下一篇和相关文章截图；并补充无封面、无作者、无上一篇/下一篇、无相关文章等边界场景。未完成这些对照前，不宣称文章页像素级视觉一致。

#### Batch 4 第二轮：文章页视觉基线与稀疏内容边界（2027-01-02）

- 经典文章标题底部间距由 15px 调整为 Joe6 对照值 30px；正文容器 padding 调整为 `15px 0 30px`。新增 CSS 断言锁定标题与正文间距。
- 缺失作者保护：文章作者头像/作者信息、沉浸头图 byline、版权作者行增加 Thymeleaf 条件，作者或文章 owner 为空时不输出对应的空作者 UI。单元测试覆盖这三处模板条件。
- 无相关文章保护：当 relatedPosts 和 fillerPosts 均为空时，不渲染相关文章卡片区域；保留 related_cards 总开关。新增模板条件测试。
- Halo Runtime 新增文章页桌面/移动端截图和布局采样：标题、作者信息、头像、正文、目录、操作栏、版权区、上一篇/下一篇、相关文章及页面溢出均纳入检查。
- Runtime 实测：标题 28px、font-weight 650、底部间距 30px；作者信息 12px，头像 35px；正文宽 760px、padding 15px 0 30px；目录宽 280px；操作栏宽 760px、高 52px；版权区高 106px；上一篇/下一篇区域 2 项；相关文章 2 张卡片。桌面文档宽 1432px、视口 1440px，无横向溢出。移动端视口 390px、文档宽 382px，目录隐藏，相关文章 2 张卡片，导航区为单列。
- 稀疏文章 Runtime：无分类、无沉浸头图；上一篇/下一篇两个位置均保留，其中缺失一侧显示空状态；无独立封面的相邻文章使用默认缩略图，并保留图片 fallback 标记。
- 既有文章媒体回归继续通过：桌面 iframe/video 各 760px；390px 视口下各 358px；窄屏表格在内容容器内横向滚动，不撑宽整页；目录键盘操作、Shiki/Mermaid 明暗主题、复制版权、分享、代码复制和打赏回归均通过。
- Validation `#53221296550` success；Halo Runtime `#53221296592` success；对应提交 `af7efd64ac06b34fb45e3c23a42854bd6cc64cb4`；Runtime artifact `18432799501`。Halo 2.28.1 文章页回归日志报告成功，主题资源失败、同源 HTTP 失败和页面异常均为空。

**边界覆盖说明（已由第三轮更新）：** 第三轮 Runtime 已成功构造 ownerless 文章 fixture，报告路径为 `/archives/joe-neo-ownerless-post`；实测 authorCount/avatarCount/copyrightAuthorRows 均为 0，版权区仍存在，上一篇/下一篇均无链接，relatedSectionCount/relatedCardCount 均为 0。因此缺失作者与无相关文章现已同时具备 Halo Runtime 真实模板渲染证据。截图采样验证了 Joe Neo 自身布局尺寸与响应式状态，但不等同于 Joe6/Neo 同数据、同视口的像素级视觉对照。

#### Batch 4 第三轮：Shiki 标记避让、移动端操作栏与最终回归（2027-01-02）

- Shiki 语言标记与代码文本的顶部避让已通过实际字符矩形检测：桌面代码块顶部 padding 为 32px，移动端为 28px；桌面和移动端均无语言标记/代码字符重叠。
- 移动端代码块在最右侧滚动位置仍保持内部横向滚动：容器宽 358px、内容宽 2593px、scrollLeft/maxScrollLeft 均为 2235；语言标记与代码字符仍无重叠。
- 移动端阅读操作栏加入与正文/版权区的几何重叠检查。Runtime 实测 overlap=false；版权区 top=545.06px，操作栏 top=657px、bottom=828px，未覆盖版权内容。
- 连续媒体 fixture 依次包含段落、iframe、段落、video、段落和 Mermaid；媒体宽度、段落间距与顺序均已采样。移动端 iframe/video 各 358px，文章容器 scrollWidth/clientWidth 均为 358px；宽表格在自身容器内滚动，不撑宽整页。
- 文章真实数据 fixture 与稀疏数据 fixture 均通过：正常文章具有标题、作者、头像、正文、目录、操作栏、版权、两项导航及两张相关文章卡片；ownerless fixture 的作者/头像/版权作者行均为 0，版权保留，上一篇/下一篇均为无链接空状态，相关文章区域不渲染。
- 已检查 Runtime 截图 `post-reading-desktop.png`、`post-reading-mobile.png`、`post-reading-dark.png`、`post-reading-long-title.png`、`post-reading-code-mobile-right.png`、`article-reading-desktop.png`、`article-reading-mobile.png` 和 `article-ownerless-no-related.png`。长标题可换行；暗色代码块使用 Shiki dark theme；移动端代码右侧滚动没有覆盖语言标记；稀疏文章不输出空作者/相关文章 UI。
- 最新提交 `1de37226d832461d45755af08e1684fb18b43d2e`：Validation `#53244566590` success；Halo Runtime `#53244566597` success。Runtime artifact `18443982026`。主题资源失败、同源 HTTP 失败和页面 JavaScript 异常均为 0；缺失路由的 404 是预期测试结果。点赞请求记录一次浏览器生命周期 `net::ERR_ABORTED`，但此前业务断言已确认服务端 HTTP 200，非本轮文章阅读回归失败。

**Batch 4 工程回归结论：** 文章头部、正文、目录、阅读进度、Shiki/Mermaid 明暗主题、代码复制、媒体布局、版权复制、分享、打赏、移动端操作栏避让、上一篇/下一篇和相关文章，以及缺失作者/缺失相邻文章/无相关文章等边界均有自动化或 Halo Runtime 证据；最新 Validation 与 Halo Runtime 双通过。可关闭本批工程回归。

**视觉验收限制（暂缓项）：** 已完成 Joe Neo 桌面、移动、暗色、长标题和代码横向滚动截图检查；Joe6 与 Joe Neo 在相同数据、相同视口和相同主题模式下的成对截图对照本轮明确暂缓，不作为当前开发阻塞，也不影响 Batch 4 工程回归验收。不得将其表述为已完成或像素级一致；后续有可复现 Joe6 基线环境时再补做。



#### Batch 4 最终验收结论与视觉暂缓项（2027-01-02）

- Batch 4 尚未关闭的代码、布局和边界检查已复核：Shiki 语言标记避让、移动端阅读操作栏与正文/版权区几何重叠、连续 iframe/video/Mermaid 媒体间距、窄屏表格滚动、缺失作者、无相邻文章和无相关文章均已有真实 Runtime 或自动化测试证据；未发现新的阻塞缺陷。
- 保留最新通过结果：Validation [#53244566590](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53244566590) success；Halo Runtime [#53244566597](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53244566597) success；Runtime artifact `18443982026`。
- Joe6 同条件截图对照明确登记为**暂缓项 / 非阻塞项**。本次没有完成 Joe6 与 Neo 的同数据、同视口、同主题模式成对截图，不得写成视觉对照通过；后续具备稳定 Joe6 基线环境时再补。
- **Batch 4 工程验收通过并关闭。** 关闭范围仅覆盖已记录的工程回归、布局与数据边界，不代表 Joe6 像素级视觉一致。

### 7.8 Batch 5 — 交互与主题设置（启动，2027-01-02）

**目标范围：** 搜索、导航/主题模式、点赞、Halo 原生评论、书签、分享、标签云和主题设置；不引入 Waline，不改变已通过的 Batch 4 文章布局。

**执行顺序：**
1. 盘点现有交互入口、状态管理、Halo API/插件依赖和设置默认值/保存/前端生效链路。
2. 对搜索、主题模式、点赞、书签、分享逐项核对加载、成功、失败、重复点击、未登录/未配置插件等状态。
3. 核对 Halo 原生评论的显示、登录/匿名状态、提交/回复及异常反馈；不把评论组件成功渲染等同于提交链路通过。
4. 抽查设置组的默认值、已保存值、模板 fallback 与运行时生效值，优先覆盖导航、主题模式、文章交互、代码块和评论相关设置。
5. 为发现的缺陷先补自动化测试，再做最小修复；每轮同时触发 Validation 与 Halo Runtime，并按实际结果更新记录。

**Batch 5 验收边界：** 每项功能需有代码/自动化或 Halo Runtime 证据；必须覆盖无插件、无数据、请求失败及重复操作等适用边界。Joe6 同条件截图对照仍为独立暂缓项，不阻塞 Batch 5 开发。当前仅标记 Batch 5 已启动，尚未宣称其功能验收通过。

#### Batch 5 第一轮：失败路径、重复操作与主题设置链路（2027-01-02）

- 分类标签请求在解析 HTML 前检查 `response.ok`；HTTP 错误进入现有失败兜底，避免把错误页当作文章列表缓存。
- 点赞新增同一内容的 in-flight 去重：正文与悬浮栏等多个入口同时触发时，只允许一个请求在途；失败后释放锁，允许稍后重试；成功后写入本地已点赞记录。Halo Runtime 实际请求返回 HTTP 200，点赞业务断言通过。
- 交互测试覆盖点赞去重/成功写入/失败不写入的源码契约，书签新增/取消、外站 URL 拒绝、存储写入失败及 200 条上限的实际存储行为；分类标签测试覆盖 HTTP 状态检查、错误兜底和过期请求失败不得抢占最新标签。
- 新增主题设置传播测试：校验 `settings.yaml` 的 `appearance.color_mode/light_hours`、`SERVER_CONFIG_FIELDS`、服务端 `ConfigScript.astro` 首屏注入与 `normalizeThemeConfig` 的规范化结果；覆盖 user/auto/light/dark 四种合法模式、非法值 fallback、访客切换开关和 localStorage 持久化键。
- 主题设置链路已核对：Halo 设置表单的 `appearance.color_mode/light_hours` → `SERVER_CONFIG_FIELDS` SpEL → `ConfigScript.astro` 写入 `window.__JOE_CONFIG__` 并在首屏设置 `data-mode/data-color-scheme` → `getThemeConfig()/normalizeThemeConfig` 供运行时代码读取。自动模式按浏览器本地时间计算；user 模式可访客切换并写入 `joe-neo:color-mode`；auto/light/dark 不开放手动切换。
- Validation [#53253700979](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253700979) success；Halo Runtime [#53253700925](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253700925) success，artifact `18447887261`。Validation [#53253824125](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253824125) success；Validation [#53253857527](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253857527) success。最新分类过期请求修复对应 Validation [#53253906286](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253906286) success；Halo Runtime [#53253900682](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53253900682) success，artifact `18447617080`。实际验证 Search Widget 可搜索并打开文章、书签添加/移除、Halo 点赞 POST 200、匿名评论提交 200；首页响应式、空列表、图片 fallback、文章媒体/代码块/移动端目录与操作栏、无作者/无相关文章等回归通过。日志中 upvote 请求记录同时出现一次 `net::ERR_ABORTED`，但同一目标也有 HTTP 200 response，测试断言 requestAccepted/status 200 通过；应保留该请求记录作为后续网络事件排查线索，不将其误判为 Halo API 失败。日志中两条 404 console warning 已追查：两条 URL 均为 `http://127.0.0.1:8090/__joe_neo_halo_2_28_1_missing_route__`，对应 Runtime 主动构造的 not-found fixture，测试明确断言该路由返回 404。它们不是 CSS/JS/图片/字体等主题资源缺失，也不是 Halo API 失败；`themeAssetFailures`、`sameOriginHttpFailures`、`pageErrors` 均为空。无需修改主题资源。
- 早期 Validation #53253723030 / #53253774792 曾因 Node 22 `--experimental-strip-types` 无法解析被测源码的无扩展名内部 import 而失败；已将相关测试改为源码契约检查，并保留可直接导入的书签存储行为测试。修正后的 Validation #53253824125 / #53253857527 均通过。
- **仍未完成真实 Halo 管理后台保存后重载验证。** 当前自动化已锁定字段、注入和前端规范化链路；Runtime 已验证页面交互与明暗切换，但没有通过管理后台 UI 保存设置并重新加载站点，因此不能将后台保存闭环标记为已验收。


#### Batch 5 继续：Runtime 404 归因与后台设置闭环（2027-01-02）

- 已逐条检查 Halo Runtime #148 job log：两条 404 console warning 的 URL 完全相同，均为测试主动访问的不存在路由 `/__joe_neo_halo_2_28_1_missing_route__`；同一回归步骤记录该 not-found fixture 返回 404，并断言页面标题。确认是预期负向测试信号，不是实际主题静态资源缺失。
- 不对主题资源做无依据的修改。后续可在 Runtime 采集层将预期 not-found fixture 与未预期资源 404 分开归类，减少控制台噪声。
- Halo 设置链路的静态/自动化契约检查已完成，但当前 Runtime 工作流只启动隔离 Halo、创建测试内容并跑前台 Playwright 回归；它没有执行 Halo 管理后台认证、打开主题设置、提交配置并重载站点。因此 #148 不能作为后台保存闭环的证据。
- 后台闭环应在隔离 Halo 中通过受控测试管理员会话访问主题设置页，保存至少两组配置（例如 dark + 自定义 light_hours，再切换 auto/user），重新读取服务端持久化配置，并在新页面上下文断言 `window.__JOE_CONFIG__`、`data-mode/data-color-scheme` 及访客模式开关。使用一次性 CI 管理员凭据，不读取或修改用户真实 Halo 实例。
- **本轮未声称后台设置保存/重载已通过。** 当前连接没有可用的用户 Halo 管理后台会话；须在隔离 Runtime 工作流中补齐管理端自动化和安全凭据注入后，才能完成真实保存闭环。


#### Halo 后台设置端到端自动化实现（2027-01-02，验证进行中）

- 新增独立工作流 `.github/workflows/phase-5-halo-settings-admin.yml`，仅构建主题、启动隔离 Halo 2.28.1、安装并激活主题，再运行后台设置测试；设置专用流程在测试完成后退出，不进入插件安装和前台内容回归。
- 在 `scripts/halo-2.28.1-smoke.mjs` 中增加真实管理端 Playwright 流程：使用 CI 内临时生成的管理员密码，通过 Halo Console 的主题外观设置页操作 `color_mode` 与 `light_hours`，分别保存 dark / auto / user；每次保存后读取 Halo JSON config，并打开全新访客页面验证 `window.__JOE_CONFIG__` 与首屏 `data-mode/data-color-scheme`。
- 测试结束后将原始主题配置写回并再次读取核对。测试使用隔离容器与临时管理员身份，不访问真实站点。
- 首轮运行发现测试脚本中恢复配置变量与既有变量重名，已修复为独立变量名。该语法问题发生在测试启动前，尚未触及 Halo 后台 UI 验证。
- 管理端专用工作流最新运行 [#53259673388](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53259673388) 正在执行；**在其实际管理表单保存、API readback、刷新后首屏断言通过前，不标记后台设置闭环通过，也不关闭 Batch 5。**


### 7.9 产品视觉重设计与主题设置管理体验（2027-01-02，优先推进）

**方向调整：** Batch 5 既有功能/Runtime 工程成果予以保留，不重做已通过的测试；但此前“Joe6 同条件截图对照暂缓且非阻塞”的结论被本节取代。产品视觉和设置管理体验现为正式发布门槛。当前工程验证 ZIP 不是正式成品，不发布 v1.0.0。

#### 当前基线核对
- 当前分支：`phase-5/feature-development`；HEAD：`32734dfc37954b9b8021eb5526e73d2234e71ce4`。
- 最新提交为 Runtime 设置 fixture 恢复修复。提交对应 install/build 检查和 Halo 后台设置检查已通过；Halo Runtime 在本次核对时仍为运行中，不能提前写为通过。
- Joe Neo 当前 `settings.yaml` 已将设置分为 appearance、navbar 等 Halo 原生 group，并使用 FormKit schema；组内自定义 div 标题/说明只是表单视觉分隔，不等同于独立的管理体验。
- Joe6 参考 `settings.yaml` 采用 basic、home 等原始分组；其主题样式资源位于 `templates/assets/css/`，页面模板包括 `templates/index.html`、`templates/post.html` 与 `templates/layout.html`。这些是视觉审计入口，不表示可直接复制旧实现。
- 功能清单记录 Joe6 原设置约 23 组、289 个 FormKit 字段，另有 annotation settings 约 5 份、35 个字段。Joe Neo 当前设置字段必须重新从仓库完整盘点，不能直接假定字段数量或一一对应。

#### 设计工作流
1. 建立 Joe6 稳定运行基线，固定 Halo 版本、测试数据、字体、视口和模式；先采集关键页面及交互截图。
2. 将 Joe6 页面按布局骨架、视觉层级、组件形态、状态反馈、移动端行为建立差异清单；逐项决定保留、重做或合理偏离。
3. 先完成一组端到端高辨识度页面设计，再扩展到其余页面；不以局部 token 调色替代整体布局/组件设计。
4. 全量盘点 Neo 设置字段，建立字段 ID、分组、默认值、条件表达式、运行时消费点和风险的映射表；与 Joe6 功能清单核对但不迁移旧配置。
5. 调研 Halo 2.28.1 可支持的主题设置 UI 扩展边界。优先在原生设置机制可支持范围内优化信息架构与交互；如需独立管理应用，先验证受支持的扩展方案和安装/升级路径。
6. 每轮提交设计规格/截图、实际实现和对应测试；一次集成回归覆盖功能和页面，不重复无关的完整测试。

#### 本轮结论与下一步
本次仅完成仓库基线和参考入口核对，尚未采集 Joe6/Neo 同条件成对截图，也尚未完成 Neo 全量设置字段映射；因此不能声称已完成视觉基线或设置管理重设计。下一项实质工作是建立可复现的 Joe6 与 Neo 对照环境并采集关键页面截图，同时完成 settings/annotation settings 全量字段清单。完成证据后再确定首批视觉重做模块。


#### 设置字段盘点快照（2027-01-02）

已直接读取当前分支完整 `settings.yaml` 与 `annotation-setting.yaml`，按实际 FormKit 声明计数；这是 Neo 当前值，与 Joe6 参考清单分开记录：

| Neo 设置组 | FormKit 字段数 |
|---|---:|
| appearance | 9 |
| navbar | 25 |
| effects | 20 |
| home | 57 |
| blogger | 26 |
| aside | 49 |
| post | 44 |
| share | 9 |
| about | 47 |
| aboutdesign | 37 |
| pages | 30 |
| seo | 7 |
| footer | 32 |
| **合计** | **392** |

- `annotation-setting.yaml` 当前有 5 份 AnnotationSetting 文档、17 个 FormKit 字段；其中包括菜单图标、独立页面、文章和链接/链接分组元数据设置。
- Joe6 `settings.yaml` 参考基线为 23 组、289 个 FormKit 字段。两边字段结构与分组并不一一对应；不得把 Joe6 旧字段直接复制为 Neo 迁移要求，也不能仅比较字段总数判断完整度。
- 以上是静态 schema 数量快照，不代表字段已逐项映射、后台体验已验收或每个字段都在运行时被正确消费。下一步需为 392 + 17 个字段建立字段 ID、依赖条件、默认值、运行时消费点、风险和改版建议的映射表，并检查重复/废弃/未消费字段。


#### Joe6 产品主线第一轮：经典首页默认与主题工作台（2027-01-02）

- 根据 Joe6 首页默认信息层级，调整 Neo 新安装配置的默认呈现：关闭评论者头像、手机端紧凑首页、继续阅读提示、那年今日、新文章/更新标记、分类标签页。相关功能仍保留为可选项；此变更只影响新初始化的主题配置，不会覆盖已有站点已保存的值。
- 首页文章列表继续使用 Joe6 的左图右文列表作为默认布局；缩略图默认仍关闭，与 Joe6 原始默认行为一致。首页轮播、精选推荐和首屏大图仍由站长主动开启。
- 新增主题 UI provider 页面 ThemeStudio.vue，在 Halo Console 的主题菜单下注册「Joe Neo 工作台」。该页面提供常用外观设置的专属编辑区、即时色彩预览、常用设置分组入口，并通过 Halo 主题 json-config API 保存与重新读取确认；保存前重新读取最新配置，只合并 appearance 字段，避免覆盖其他设置组。
- 当前工作台首轮只承载颜色模式、浅色时段、内容宽度和浅/暗主题色；其余配置仍由 Halo 原生设置表单承载。不得将本轮描述为 392 个设置字段已全部迁入自定义界面。
- 已在 Halo Runtime 管理端回归脚本中增加工作台路由加载、已保存内容宽度读取、保存后 API readback、其他设置组未被覆盖及截图采集。待最新 Halo Runtime 实际通过后，才标记管理体验首轮验收。
- 本轮属于 Joe6 风格产品重设计的第一步：先让新安装默认回到经典首页层级，并建立独立管理入口。前台页面结构、文章卡片、导航与侧栏的进一步视觉重做仍未完成；仍需按 Joe6 同条件截图对照逐批推进。
