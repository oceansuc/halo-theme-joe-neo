# Joe Neo v1.0.0 风险登记册（阶段 1）

> 风险基线来自 Joe6 `feature/remove-waline` 的静态审计。等级是工程优先级，不是已证实的安全漏洞评级。所有修复必须进入后续独立任务并做回归。

| ID | 等级 | 风险 | 证据/位置 | 建议处理方向 | 阶段 |
|---|---|---|---|---|---|
| R-01 | P1 | 品牌名、主题 ID 和资源路径强耦合，重命名容易漏改 | `theme.yaml`、`settings.yaml`、多个模板、`ThemeConfig.BASE_RES_URL`、JS 日志、`joe-dplayer` | 先定义唯一命名常量和资源路径规范，建立自动扫描门禁；不做盲目全局替换 | 架构/品牌迁移 |
| R-02 | P1 | Joe3 文档列出 `joe-pdf`，但自定义元素定义已注释 | `custom.js` 第 26–44 行；`docs/docs/theme-style/custom-labels.md` PDF 章节 | 明确兼容承诺；恢复时验证 PDF.js viewer、资源路径和移动端；否则需保留兼容提示和迁移策略 | 内容兼容 |
| R-03 | P1 | Halo 2.28.1 未有实际安装和浏览器运行证据 | `theme.yaml` 仅声明 `requires: >=2.22.2`；CI 只打包/校验 ZIP | 建立 Halo 2.28.1 测试实例，覆盖模板、设置、Finder/API、评论和插件 | 兼容性测试 |
| R-04 | P1 | 自动提交构建产物存在非快进推送失败 | `.github/workflows/release.yml` 第 32–45 行；三个失败 run 日志均为 `[rejected] ... (fetch first)` | 不在构建 job 中直接推送生成文件；改为 CI 验证构建产物与仓库一致，或独立生成 PR | 工程基础设施 |
| R-05 | P1 | CSS 与 JS 生成物同步策略不一致 | Rolldown 同时输出 min JS/CSS；Workflow 只 diff/add `templates/assets/js/min` | 将生成产物统一纳入构建校验；禁止 CI 只提交 JS 而遗漏 CSS | 工程基础设施 |
| R-06 | P1 | 无自动化单元/浏览器回归测试 | `package.json` 无 test/lint/typecheck 脚本；无 tests 目录；无 Vitest/Playwright/Cypress | 先建立关键功能基线，再逐步增加 Vitest 和 Playwright；不要求一次性全覆盖 | 测试体系 |
| R-07 | P1（条件性） | 自定义元素使用字符串拼接和 `innerHTML`，部分属性可进入 href/src/HTML | `custom.js` 中 joe-abtn、joe-anote、joe-copy、joe-tabs、joe-collapse 等 | 明确内容作者信任边界；对 URL 协议做白名单校验；必要时使用 DOM API/textContent 或可信 HTML 策略 | 安全审计 |
| R-08 | P2 | 评论解锁代码覆盖全局 `window.fetch`，且依赖特定 Halo 评论请求形式 | `custom.js` 第 260–380 行；`commentWidgetPluginCheckComment` | 取消全局 monkey patch；优先使用 Halo 评论事件/稳定 API；验证多组件、登录用户、匿名用户和失败路径 | 评论模块 |
| R-09 | P2 | 评论解锁按 20 条分页查询评论，可能递归请求并有用户身份匹配歧义 | `custom.js` `findFirstMyComment`；代码注释已承认 displayName 重名误判 | 评估服务端可用的身份标识/评论事件；限制请求频率和页数；处理 401/403/429/超时 | 评论模块 |
| R-10 | P2 | 相册设置与实际脚本/模板存在疑似脱节 | `settings.yaml` photos.enable_photos_effect=false、photos_gap；`themeSettingVariable.html` 将 effect 固定 true、gap 固定 10；`photos.html` 固定 wow/fadeIn | 逐项映射设置字段到实际 DOM/CSS/JS；补充设置行为测试 | 设置审计 |
| R-11 | P2 | `post.html` 的 post_copyright fragment 路径包含双斜杠 | `templates/post.html` 中 `modules//macro/post_copyright` | 在 Halo 实际模板解析中确认；若为容错路径，规范化为标准路径并回归版权模块 | 模板兼容 |
| R-12 | P2 | 页面中存在重复 HTML id | `config.html` 和 `themeSettingVariable.html` 都定义 `theme-config-getter` | 合并配置脚本或改为唯一 ID；验证 clean() 清理逻辑 | 模板/脚本 |
| R-13 | P2 | 第三方资源体积大，且部分资源疑似未被主题直接引用 | halo-comment 约 5.48 MB/1,396 文件；PDF.js 约 6.47 MB/250 文件；KaTeX 约 2.28 MB | 生成资源引用图和 Network 基线；逐项确认后再移除/延迟加载，不能只按目录名删除 | 性能/资源 |
| R-14 | P1 | 多个 vendored 库未见随库分发的许可证/NOTICE 文件 | 当前树中除根 LICENSE 和 PDF.js cmaps LICENSE 外，未发现其他命名 LICENSE/NOTICE 文件 | 建立第三方资源来源、版本、许可证和修改记录；发布前完成许可证核验 | 供应链/发布 |
| R-15 | P2 | 动态动画/鼠标效果脚本有持续 RAF、timer 或全局事件副作用 | `templates/assets/effect/` 21 个脚本；部分使用全局 `window.onresize`、持续动画循环 | 加入 reduced-motion、性能降级和事件清理；限制移动设备/低功耗模式 | 性能/无障碍 |
| R-16 | P2 | 外部服务形成运行时依赖 | Iconfont CDN、Jinrishici、Seniverse、Hitokoto、音乐平台/视频 iframe 等 | 盘点隐私、可用性、CSP、超时和降级行为；减少非必要外链 | 可靠性/隐私 |
| R-17 | P2 | 主题配置字段数量多，缺少配置项到实现的自动映射 | 23 组、289 个 FormKit 字段；部分设置存在硬编码或疑似未消费 | 建立设置字段使用清单和配置回归，删除/隐藏字段前先确认兼容 | 设置架构 |
| R-18 | P3 | 工程中保留未被当前发布流程使用的 Gradle 工程文件 | `build.gradle`、`settings.gradle`、Gradle Wrapper；CI 仅运行 pnpm | 确认历史用途后决定移除或保留说明，避免双构建入口造成误解 | 工程整理 |
| R-19 | P3 | VitePress 文档独立依赖，当前未见文档构建 CI | `docs/package.json`；VitePress 配置和 README 链接仍为 Joe6 | 将文档构建纳入 CI；检查文档链接、base 路径和发布地址 | 文档/CI |

## 重要判定说明

- R-02 是静态代码与文档不一致的明确问题；当前未声称 PDF 功能已可用。
- R-04 的根因已由 Actions 日志确认是 Git 非快进推送被拒绝；是否由并发或外部提交触发，不能仅凭日志定论。
- R-05 是 Workflow 明确只提交 min JS，而构建配置同时生成 min CSS 的流程不一致。
- R-07 是需要按 Halo 内容编辑权限和真实 HTML 过滤机制评估的安全风险，不代表已证明可被匿名用户利用。
- R-10 是配置定义与硬编码值不一致的明确静态线索，最终影响范围需要浏览器验证。
- R-11 需通过 Halo Thymeleaf 模板解析确认，不能只凭双斜杠文本断言页面一定失败。
- R-13 中“疑似未引用”必须经过全局引用/网络请求确认后才能删除。
- R-14 仅说明仓库内缺少可见的逐库许可证文件，不代表上游项目一定没有许可证；必须逐项追溯上游来源。

## 进入开发前必须处理

P1 风险需在对应开发阶段设置为阻断项。P2 风险必须分配明确模块和回归用例。P3 风险可以在工程清理阶段处理，但不得影响发布可重复性。
