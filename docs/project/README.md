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
13. [阶段 3 Joe Next 全量 Astro 构建验证](./12-joe-next-astro-full-build-validation.md)
14. [阶段 3 Halo 2.28.1 实际安装与页面渲染验证](./13-halo-2.28.1-integration-validation.md)
15. [阶段 2 架构修订：Astro 原生构建路径（已批准）](./14-phase-2-architecture-amendment-astro.md)

## 当前执行状态

- 阶段 0：立项决策已确认。
- 阶段 1：静态源码审计已验收通过。
- 阶段 2：原始技术架构设计已完成；2027-01-01 用户进一步批准构建架构修订，正式采用 Astro 原生构建链和经审查的 Astro integrations；官方 Halo Vite 插件不作为 Astro 主构建入口。修订记录见 `14-phase-2-architecture-amendment-astro.md`，原决策文件保留作为历史记录。
- 阶段 3：隔离试验已通过 parser 适配、60 文件字节级 round-trip、最小 Vite fixture，以及 Joe Next 固定源码基线的完整 Astro 构建与主题打包；Halo 2.28.1 隔离安装、主题激活及首页/归档/分类/标签/文章/独立页面/404，以及 4 个自定义页面模板的渲染已通过；两条通用 Console 404、分类/标签/作者详情路由和插件页面仍待跟进。
- 构建架构决策已修订：Joe Next 使用 Astro；Joe Neo 主构建采用 Astro 原生链与经审查的 Astro integrations，不叠加会覆盖 Astro root/entry 配置的 Halo Vite 插件。官方插件 parser 适配和 Vite fixture 仅作为独立验证成果保留。
- 阶段 4：功能完善，尚未开始。
- Halo 2.28.1 实际运行兼容性：核心路由和 4 个自定义页面模板 smoke test 已通过；插件页面、分类/标签/作者详情路由、第三方 fragment 调用及交互回归仍未验收。下一步扩展真实数据、插件安装分支、fragment 调用和交互验收。

**重要：** 阶段 1 通过表示源码资产和主要架构已完成静态盘点，风险与未执行测试均已登记。阶段 2 设计已评审批准。阶段 3 的 parser/Vite fixture 结果仅适用于独立插件试验；Joe Next 全量 Astro 构建和 Halo 2.28.1 核心路由 smoke test 已通过，但尚不代表全部模板、插件页面和交互的运行兼容性通过。阶段 4 尚未开始。任何未执行测试不得标记为通过。


15. [阶段 2 架构修订：Astro 原生构建路径（已批准）](./14-phase-2-architecture-amendment-astro.md)
