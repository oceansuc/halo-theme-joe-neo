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

## 当前执行状态

- 阶段 0：立项决策已确认；源码基础已修订为 Joe Next 为主、Joe6 为辅。
- 旧正文组件：不继承 Joe3/Joe6 旧组件兼容层；保留 Halo 原生 HTML 等内容渲染能力，Pages 仍需单独审计。
- 阶段 1：已有静态源码审计交付物；其原有 Joe6 基线结论需按新的源码基础重新核对，不代表 Joe Next 已完成审计。
- 阶段 2：已有架构设计材料；需按 Joe Next 的 Astro/Vite 工程结构复核技术路线。
- 阶段 3：官方 Halo Vite 插件 v1.0.3 parser adapter V2 已固化，15/15 边界测试、60/60 Joe6 辅助模板 byte-roundtrip、官方插件自身构建和最小 Vite fixture 5/5 通过。Joe Next 固定 commit 的完整 Astro 生产构建也已通过：20/20 页面模板、20/20 parser round-trip、118/118 public 原样复制、189 个生成资源、资源路径零缺失、两次 clean build 的 templates 与解包包内容 SHA-256 一致。详见 [Parser 适配器报告](./11-phase-3-parser-adapter-hardening.md) 和 [Joe Next 全量构建报告](./12-joe-next-astro-full-build-validation.md)。
- Halo 2.28.1 临时实例安装/激活 Joe Next 主题、主题 JSON 配置保存回读、PluginLinks 2.6.0、PluginMoments 1.20.1、PluginPhotos 2.2.1 安装启动和真实 Link/Moment/Photo 数据路由均已通过。18 个实际页面返回 200，预期不存在路由返回 404；五个插件 JAR 自带模板实际调用 layout.html fragment 成功。非预期同源 HTTP 失败、主题资源失败、请求失败和 JavaScript pageerror 均为 0。详见 [Halo 2.28.1 运行验收报告](./13-halo-2.28.1-runtime-and-plugin-fragment-validation.md)。
- 阶段 4：功能完善尚未开始。

**重要验收边界：** parser adapter V2、最小 Vite fixture、Joe Next 固定 commit 的全量 Astro 构建/可重复构建门禁，以及当前三个官方插件版本的 Halo 2.28.1 fallback-template runtime fragment 验收均已通过；但这仍不等于 Joe Neo 正式主题已经迁移。Joe Next 自身五个同名插件覆盖模板、公开 RSS 朋友圈数据、装备插件、具体设置值修改后的前台效果、评论/搜索/点赞/收藏交互，以及 Thymeleaf 缓存开启回归仍未验收。

源码基础选择及其与旧文档的冲突处理，以 [源码基础选择与继承策略](./10-source-baseline-decision.md) 为准。任何未执行测试不得标记为通过。
