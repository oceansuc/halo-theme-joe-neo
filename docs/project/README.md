# Joe Neo 项目文档

本目录保存 Joe Neo v1.0.0 的项目管理基线、技术设计任务和验收规则。

## 正式项目文件

1. [项目立项书](./01-project-charter.md)
2. [技术架构设计任务书](./02-architecture-design-task.md)
3. [阶段验收标准](./03-stage-acceptance-criteria.md)

## 源码审计交付物

4. [阶段 1 初步审计记录](./04-phase-1-initial-audit.md)
5. [阶段 1 完整源码审计报告](./04-phase-1-complete-audit.md)
6. [功能资产清单](./05-feature-inventory.md)
7. [风险登记册](./06-risk-register.md)
8. [回归测试基线](./07-regression-test-baseline.md)
9. [模块依赖关系图](./08-module-dependency-map.md)
10. [完整文件资产 CSV](./asset-inventory.csv)

## 技术架构设计

11. [阶段 2 目标技术架构设计（已批准）](./09-phase-2-architecture-design.md)
12. [阶段 3 Parser 兼容适配与最小 Vite fixture 验证](./11-phase-3-parser-compatibility-and-vite-fixture.md)

## 当前执行状态

- 阶段 0：立项决策已确认。
- 阶段 1：静态源码审计已验收通过。
- 阶段 2：技术架构设计已于 2027-01-01 评审批准；设计交付完成。
- 阶段 3：隔离试验已通过 parser 适配、60 文件字节级 round-trip 和最小 Vite fixture 验证；尚未导入 Joe Next 正式源码，也未完成完整主题构建与 Halo 运行验收。
- 阶段 4：功能完善，尚未开始。
- Halo 2.28.1 实际运行兼容性：尚未验证。

**重要：** 阶段 1 通过表示源码资产和主要架构已完成静态盘点，风险与未执行测试均已登记。阶段 2 设计已评审批准。阶段 3 的 parser 与最小 fixture 结果仅适用于隔离试验分支，不代表完整主题或 Halo 2.28.1 兼容性通过。阶段 4 尚未开始。任何未执行测试不得标记为通过。
