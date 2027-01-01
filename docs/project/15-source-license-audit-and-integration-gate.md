# Joe Next / Joe3 源码许可证初审与正式接入门禁

- 审计日期：2027-01-01
- 审计状态：**许可证文本已识别；完整资产与第三方许可证审计未完成**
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

Joe3 仓库默认分支 `main` 根目录的 `LICENSE` 同样标示 CC BY-NC-SA 4.0。Joe3 的具体继承文件、图片、字体及其他资产仍需逐项确认来源，不能仅凭仓库根许可证推定每一项第三方资产都由该许可证覆盖。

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

## 3. 当前尚未完成的版权 / 许可证审计

目前已识别仓库级许可证，但还没有完成以下项目的逐文件清查：

- `public/assets` 中图片、头像、背景、Logo、字体、鼠标皮肤等资源的权利来源。
- Iconify 图标集、图标数据和其他静态素材的各自许可证与保留声明。
- Astro / Swup / Swiper / PhotoSwipe / GSAP / tocbot / vConsole 等生产依赖及构建工具的许可证清单。
- Joe Next 中继承自 Joe3/Joe2 的具体代码边界、原作者署名要求和可能不受仓库许可证覆盖的第三方内容。
- 上游作者是否曾授予超出 CC BY-NC-SA 4.0 的特别授权；目前没有核验到可供本项目依赖的书面商业授权文本。

因此本文件是接入前的许可证风险初审，不是完整 SBOM、版权清单或法律意见。

## 4. 正式接入决策

**当前不执行 Joe Next 正式源码导入，不改变 main，也不移除旧构建链。**

原因并非构建或 Halo 运行测试失败，而是技术验收已取得成功基线后，许可证仍构成独立的发布门槛。按项目当前信息，不能默认 Joe Next 代码可以按 MIT、Apache-2.0、GPL 或 Joe Neo 自定义许可证重新发布，也不能默认原作者 README 所称的授权包含商业用途。

后续可按用途分支决定：

| 预期用途 | 建议门槛 |
|---|---|
| 个人使用、明确非商业的改编 | 在继续逐项核查资产与依赖后，保留 CC BY-NC-SA 4.0 署名、变更标记及 ShareAlike 要求，再进行受控源码接入 |
| 公开发布且不确定是否商业 | 先书面确认发布模式、收入/推广/服务关系与许可证适用范围，再决定是否接入 |
| 商业、付费、客户交付或计划另行闭源 / 采用宽松许可证 | 在导入前取得权利人明确、可留档的商业及再许可授权；若无法取得，则不要把受限源码作为正式基线，改为独立实现或选择许可证允许的其他来源 |

此表是工程项目的风险控制门槛，不构成法律意见。如用途边界不清晰，正式导入保持阻断状态。

## 5. 与阶段 3 的关系

- Parser adapter、完整 Astro 构建、可重复构建与 Halo 2.28.1 runtime 已有独立验收报告。
- 标准主题包的四个插件路由覆盖模板、PluginLinks RSS、真实主题设置变更、搜索、收藏、点赞及评论已有成功基线，见 [阶段 3 插件覆盖、RSS 与交互回归报告](./14-phase-3-plugin-overrides-rss-and-interaction-regression.md)。
- 最新诊断复跑还在检查点赞请求是否存在重复/取消请求；这一诊断项不能改变前述已经通过的业务交互断言，但在最终报告中须如实保留。
- 正式源码接入仍受许可证和逐文件资产来源审计约束。只有用途授权明确、资产来源闭环后，才可拟定源码导入方案。

**结论：技术路径可继续；正式源码接入暂缓。先解决许可证兼容性，再决定是否导入 Joe Next。**
