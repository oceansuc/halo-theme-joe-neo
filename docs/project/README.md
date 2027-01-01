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
- 阶段 3：隔离试验已通过 parser 适配、60 文件字节级 round-trip、最小 Vite fixture，以及 Joe Next 固定源码基线的完整 Astro 构建与主题打包；Halo 2.28.1 隔离安装、主题激活、首页/归档/分类/标签/分类详情/标签详情/作者详情/文章/独立页面/404 和 4 个自定义页面模板渲染均已通过。CI run 53075377670 已定位两条 Console 404 为主动执行的不存在路由测试消息；非预期同源 HTTP 失败、请求失败、主题资源失败和 pageerror 均为 0。插件页面和第三方 fragment 运行时仍待跟进。
- 构建架构决策已修订：Joe Next 使用 Astro；Joe Neo 主构建采用 Astro 原生链与经审查的 Astro integrations，不叠加会覆盖 Astro root/entry 配置的 Halo Vite 插件。官方插件 parser 适配和 Vite fixture 仅作为独立验证成果保留。
- 阶段 4：功能完善，尚未开始。
- Halo 2.28.1 实际运行兼容性：核心路由、分类/标签/作者详情和 4 个自定义页面模板 smoke test 已通过；PluginLinks/PluginMoments/PluginPhotos 安装后的真实数据分支、moment/photo 插件详情页对 layout.html 的 fragment 调用、装备页和交互回归仍未验收。官方插件版本及源码契约已完成初步核对，详见 `13-halo-2.28.1-integration-validation.md`。

**重要：** 阶段 1 通过表示源码资产和主要架构已完成静态盘点，风险与未执行测试均已登记。阶段 2 设计已评审批准。阶段 3 的 parser/Vite fixture 结果仅适用于独立插件试验；Joe Next 全量 Astro 构建和 Halo 2.28.1 核心及分类/标签/作者详情路由 smoke test 已通过，但尚不代表第三方插件页面、运行时 fragment 和交互完成验收。阶段 4 尚未开始。任何未执行测试不得标记为通过。


15. [阶段 2 架构修订：Astro 原生构建路径（已批准）](./14-phase-2-architecture-amendment-astro.md)
