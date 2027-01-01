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

## 当前执行状态

- 阶段 0：立项决策已确认；源码基础已修订为 Joe Next 为主、Joe6 为辅。
- 旧正文组件：不继承 Joe3/Joe6 旧组件兼容层；保留 Halo 原生 HTML 等内容渲染能力，Pages 仍需单独审计。
- 阶段 1：已有静态源码审计交付物；其原有 Joe6 基线结论需按新的源码基础重新核对，不代表 Joe Next 已完成审计。
- 阶段 2：已有架构设计材料；需按 Joe Next 的 Astro/Vite 工程结构复核技术路线。
- 阶段 3：已将官方 Halo Vite 插件 v1.0.3 的 parser 修复固化为独立、版本锁定、幂等的适配器；12/12 parser 边界测试、60/60 Joe6 辅助模板 byte-roundtrip、官方插件构建和最小 Vite MPA/fragment/public-assets/resource-path fixture 5/5 均通过。完整 Joe Next 生产构建、全部正式模板/资源输出、可重复构建和 Halo 2.28.1 运行时验收仍未完成。详见 [阶段 3 Parser 适配器报告](./11-phase-3-parser-adapter-hardening.md)。
- Halo 2.28.1 实际安装和页面渲染：尚未验证。
- 阶段 4：功能完善尚未开始。

**重要验收边界：** parser 无损验证和最小 Vite fixture 通过不等于完整 Joe Next 生产构建成功；完整构建成功也不等于 Halo 2.28.1 实际运行兼容。MPA 入口、templates 输出、Thymeleaf fragment 独立输出、public/assets 复制、资源路径和构建产物完整性全部通过后，才能判定构建阶段通过。Halo 2.28.1 实际安装、启用和页面渲染测试通过后，才能判定运行时兼容性通过。

源码基础选择及其与旧文档的冲突处理，以 [源码基础选择与继承策略](./10-source-baseline-decision.md) 为准。任何未执行测试不得标记为通过。
