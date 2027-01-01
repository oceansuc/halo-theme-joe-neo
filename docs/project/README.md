# Joe Neo 项目文档

本目录保存 Joe Neo v1.0.0 的项目管理基线、技术设计任务、源码继承决策和验收规则。

## 正式项目文件

1. [项目立项书](./01-project-charter.md)
2. [技术架构设计任务书](./02-architecture-design-task.md)
3. [阶段验收标准](./03-stage-acceptance-criteria.md)
4. [源码基础选择与继承策略（Joe Next 为主，Joe6 为辅）](./10-source-baseline-decision.md)

## 源码审计交付物

5. [阶段 1 初步审计记录](./04-phase-1-initial-audit.md)
6. [阶段 1 完整源码审计报告](./04-phase-1-complete-audit.md)
7. [功能资产清单](./05-feature-inventory.md)
8. [风险登记册](./06-risk-register.md)
9. [回归测试基线](./07-regression-test-baseline.md)
10. [模块依赖关系图](./08-module-dependency-map.md)
11. [完整文件资产 CSV](./asset-inventory.csv)

## 技术架构设计

12. [阶段 2 目标技术架构设计](./09-phase-2-architecture-design.md)
13. [阶段 3 Parser 适配器固化与最小 Vite fixture 验证](./11-phase-3-parser-adapter-hardening.md)
14. [阶段 3 Joe Next 全量 Astro 生产构建与可重复构建验证](./12-joe-next-astro-full-build-validation.md)
15. [阶段 3 Halo 2.28.1 实际运行与插件 Fragment 验收](./13-halo-2.28.1-runtime-and-plugin-fragment-validation.md)
16. [阶段 3 插件覆盖模板、RSS 与交互回归](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)
17. [Joe Next / Joe3 源码许可证初审与正式接入门禁](./15-source-license-audit-and-integration-gate.md)

## 当前执行状态

- 阶段 0：立项决策已确认；源码基础已修订为 Joe Next 为主、Joe6 为辅。
- 旧正文组件：不继承 Joe3/Joe6 旧组件兼容层；保留 Halo 原生 HTML 等内容渲染能力，Pages 仍需单独审计。
- 阶段 1：已有静态源码审计交付物；其原有 Joe6 基线结论需按新的源码基础重新核对，不代表 Joe Next 已完成审计。
- 阶段 2：已有架构设计材料；需按 Joe Next 的 Astro/Vite 工程结构复核技术路线。
- 阶段 3：官方 Halo Vite 插件 v1.0.3 parser adapter V2 已固化，15/15 边界测试、60/60 Joe6 辅助模板 byte-roundtrip、官方插件自身构建和最小 Vite fixture 5/5 通过。Joe Next 固定 commit 的完整 Astro 生产构建也已通过：20/20 页面模板、20/20 parser round-trip、118/118 public 原样复制、189 个生成资源、资源路径零缺失、两次 clean build 的 templates 与解包包内容 SHA-256 一致。详见 [Parser 适配器报告](./11-phase-3-parser-adapter-hardening.md) 和 [Joe Next 全量构建报告](./12-joe-next-astro-full-build-validation.md)。
- Halo 2.28.1 临时实例已完成两种模式回归：一套移除四个 Joe Next 插件覆盖模板，验证插件 JAR 自带模板 fragment；另一套使用完整标准主题 ZIP，开启 Thymeleaf 缓存，验证四个主题覆盖模板、照片详情 JAR fallback、真实 RSS 朋友圈输出、主题设置修改/恢复、搜索、收藏、点赞和匿名评论提交。详情见 [Halo 2.28.1 基础运行报告](./13-halo-2.28.1-runtime-and-plugin-fragment-validation.md) 与 [插件覆盖、RSS 和交互回归报告](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)。
- Joe Next 根目录许可证为 CC BY-NC-SA 4.0；Joe3 根 LICENSE 也标示相同许可证。第三方资源/字体/图标许可证和授权范围尚未逐项闭环，正式源码导入暂缓。见 [许可证审计与接入门禁](./15-source-license-audit-and-integration-gate.md)。
- 阶段 4：功能完善尚未开始。

**重要验收边界：** parser adapter V2、最小 Vite fixture、Joe Next 固定 commit 的全量 Astro 构建/可重复构建、Halo 2.28.1 的插件 JAR fragment fallback，以及标准主题包的覆盖模板、RSS、设置和核心交互均已有成功基线。点赞测试仅观察到一条 POST 和一个 HTTP 200 响应，按钮状态成功更新；同时 Playwright 对同一 URL/请求体记录一条 `net::ERR_ABORTED` 取消事件，没有第二条独立 POST，根因尚未确定。装备插件未纳入本轮。所有测试仍是 Joe Next 基线的隔离验证，不表示 Joe Neo 已正式迁移；源码接入还受 CC BY-NC-SA 4.0 用途限制与资源来源审计约束。

源码基础选择及其与旧文档的冲突处理，以 [源码基础选择与继承策略](./10-source-baseline-decision.md) 为准。任何未执行测试不得标记为通过。
