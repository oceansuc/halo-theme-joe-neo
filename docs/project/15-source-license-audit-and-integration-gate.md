# Joe Next / Joe3 源码许可证初审与正式接入门禁

- 审计日期：2027-01-01
- 审计状态：**历史初审记录；后续处置见文末所有者确认**
- 使用源码基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 对应阶段：Joe Neo 阶段 3，正式源码接入前置门禁

## 1. 已核对的许可证信息

### Joe Next

固定源码 commit 的根目录 `LICENSE` 文件第一行明确为：

`Attribution-NonCommercial-ShareAlike 4.0 International`

即 Creative Commons CC BY-NC-SA 4.0。审计对象是固定 commit 的文件内容，而不是依赖 GitHub 仓库 API 的 `license.spdx_id` 元数据；该仓库 API 元数据返回 `NOASSERTION`，不能替代根目录 LICENSE 的明确文本。

- 固定版本文件：[Joe Next LICENSE @ 5bf5f470](https://github.com/acanyo/theme-joe-next/blob/5bf5f47084e261b5de438d124fb7f7a82641dddd/LICENSE)
- 项目说明：[Joe Next README @ 5bf5f470](https://github.com/acanyo/theme-joe-next/blob/5bf5f47084e261b5de438d124fb7f7a82641dddd/README.md)

README 将 Joe Next 描述为基于 Joe3 重构，并说明 Joe3 的前身为 Joe2。README 中关于已获原作者授权的叙述，不能单独证明额外的商业授权范围、授权对象、再许可权限或具体授权条款。

### Joe3 辅助源码

Joe3 仓库默认分支 `main` 根目录的 `LICENSE` 同样标示 CC BY-NC-SA 4.0。Joe3 的具体继承文件、图片、字体及其他资产仍需逐项确认，不能仅凭仓库根许可证推定每一项第三方资产都由该许可证覆盖。

- [Joe3 LICENSE](https://github.com/jiewenhuang/halo-theme-joe3.0/blob/main/LICENSE)
- [Joe3 仓库](https://github.com/jiewenhuang/halo-theme-joe3.0)

## 2. CC BY-NC-SA 4.0 对接入决策的影响

Creative Commons 官方说明该许可证允许在遵守条款的前提下复制、传播及改编，但有三项核心要求：

1. **署名（BY）**：应给予适当署名、提供许可证链接，并标记修改；不得暗示原作者背书。
2. **非商业（NC）**：许可范围限于非商业用途；未经额外授权，不应把该源码作为商业用途或商业化交付的授权依据。
3. **相同方式共享（SA）**：分享基于该素材的改编作品时，须按相同或许可证允许的兼容方式授权。

官方说明：
- [CC BY-NC-SA 4.0 Deed](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en)
- [CC BY-NC-SA 4.0 Legal Code](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.en)

“非商业”的法律定义及具体边界应以完整法律文本和具体用途判断，不能简单等同于“没有直接卖主题”。涉及网站盈利、客户项目、赞助、广告、付费部署、收费定制、打包分发或其他商业优势时，应先取得针对该用途的明确许可，而不是自行假定符合 NC。

## 3. 初审时登记的待核实事项

以下是本文件初次编写时记录的待核实事项，不再作为当前工作的重复审计任务：

- `public/assets` 中图片、头像、背景、Logo、字体、鼠标皮肤等资源的权利来源。
- Iconify 图标集、图标数据和其他静态素材的各自许可证与保留声明。
- Astro / Swup / Swiper / PhotoSwipe / GSAP / tocbot / vConsole 等生产依赖及构建工具的许可证清单。
- Joe Next 中继承自 Joe3/Joe2 的具体代码边界、原作者署名要求和可能不受仓库许可证覆盖的第三方内容。
- 上游作者是否曾授予超出 CC BY-NC-SA 4.0 的特别授权。

本文件保留初审时的证据和风险记录，不作为完整 SBOM、版权清单或法律意见。

## 4. 初审时的正式接入决策

初审当时的决策为：不执行 Joe Next 正式源码导入，不改变 `main`，也不移除旧构建链。该决策是基于当时掌握的信息作出的阶段性阻断，不代表后续项目所有者确认后仍必须维持阻断。

## 5. 与阶段 3 的关系

- Parser adapter、完整 Astro 构建、可重复构建与 Halo 2.28.1 runtime 已有独立验收报告。
- 标准主题包的四个插件路由覆盖模板、PluginLinks RSS、真实主题设置变更、搜索、收藏、点赞及评论已有成功基线，见 [阶段 3 插件覆盖、RSS 与交互回归报告](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)。
- 最新诊断复跑记录：点赞请求只观察到一条 POST 和 HTTP 200，同时对同一请求记录一条 `net::ERR_ABORTED` 事件；没有第二条独立 POST，根因保留为诊断项。
- 正式源码接入的实施顺序见 [Joe Neo 正式源码接入实施方案](./16-formal-source-integration-plan.md)。

## 6. 所有者后续确认

2027-01-01，项目所有者明确表示：**源码来源与授权情况已经由其自行核实，不需要本项目重复核实，并要求直接进入下一步。**

因此，后续工程工作按所有者已完成的外部核实结果继续，不再重复进行 Joe Next → Joe3 → Joe2 来源链或许可核验。实际导入时仍需依照所有者已确认的授权条件保留相应许可证文本、署名、NOTICE 和修改说明；本项目不擅自把上游许可替换为未经确认的宽松许可证。

**当前状态：进入正式源码接入实施准备。下一步按 Phase A 导入固定 Joe Next 源码快照；本文件作为历史初审记录保留，不再阻断该工作。**
