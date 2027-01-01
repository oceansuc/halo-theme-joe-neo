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

## 技术架构与阶段验收

12. [阶段 2 目标技术架构设计](./09-phase-2-architecture-design.md)
13. [阶段 3 Parser 适配器固化与最小 Vite fixture 验证](./11-phase-3-parser-adapter-hardening.md)
14. [阶段 3 Joe Next 全量 Astro 生产构建与可重复构建验证](./12-joe-next-astro-full-build-validation.md)
15. [阶段 3 Halo 2.28.1 实际运行与插件 Fragment 验收](./13-halo-2.28.1-runtime-and-plugin-fragment-validation.md)
16. [阶段 3 插件覆盖模板、RSS 与交互回归](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)
17. [Joe Next / Joe3 源码许可证初审与接入门禁（历史初审记录）](./15-source-license-audit-and-integration-gate.md)
18. [Joe Neo 身份隔离阶段记录](./17-joe-neo-identity-isolation.md)
19. [Joe Neo 正式源码接入实施方案](./16-formal-source-integration-plan.md)
20. [Phase C 模板与资源边界静态审计](./18-phase-4-template-resource-boundary-audit.md)
21. [Phase 4 发布准备与最终审计报告](./20-phase-4-final-audit.md)

## 当前执行状态

- 阶段 0：立项决策已确认；源码基础为 Joe Next 主线、Joe6 辅助参考。
- 阶段 1：已有静态源码审计交付物；其原有 Joe6 基线结论不代表 Joe Next 已完成源码审计。
- 阶段 2：架构设计已批准；Joe Next Astro/Vite 结构、Halo Thymeleaf 运行时边界和构建策略已形成独立决策。
- 阶段 3：官方 Halo Vite 插件 v1.0.3 parser adapter V2、最小 Vite fixture、Joe Next 固定 commit 的完整 Astro 构建/可重复构建，以及 Halo 2.28.1 的插件模板、RSS、设置和交互回归均已有成功基线。点赞仍保留一条 `net::ERR_ABORTED` 诊断事件，详见阶段 3 报告。
- 源码授权核实：项目所有者已明确表示相关来源与授权核实已自行完成，不再重复开展该项核实。第 15 号文件保留为当时的历史初审记录；后续接入按所有者已确认的授权结论落地必要声明。
- 阶段 4：固定 Joe Next commit 的源码快照已导入；Joe Neo 身份隔离核心配置已修改。Phase C 模板/资源边界审计、Phase D 双次 clean build 与包内声明检查、Phase E Halo 2.28.1 Thymeleaf cache enabled 运行回归、Phase F 最终审计均已通过。未合并 main、未发布；详见第 16、19、20 号报告。

**重要验收边界：** Phase 4 的构建和运行时验证已针对 Joe Neo 最终主题身份及安装包执行。Phase F 通过表示工程接入和发布包准备门禁完成，不代表已合并到 main 或正式发布；也不等同于针对全部第三方资产/依赖完成 SBOM 或逐项法律审查。

源码基础选择以 [源码基础选择与继承策略](./10-source-baseline-decision.md) 为准；正式接入顺序以 [源码接入实施方案](./16-formal-source-integration-plan.md) 为准。
