# Joe Neo Phase 4 — Phase F 最终审计报告

- 日期：2027-01-01
- 分支：phase-4/source-integration-plan
- 最终审计范围：主题身份、许可/署名随包情况、构建可重复性、Halo 2.28.1 cache-enabled 运行回归、分支差异及文档证据
- 结论：**工程接入与发布包准备门禁通过；未合并、未发布**

## 1. 审计结论

Phase A–F 的源码接入、身份隔离、模板/资源边界、CI 构建与 Halo 运行验证均有可追溯记录。Phase F 发现默认 Halo 打包规则不会自动收录独立 NOTICE 文件，故将包内必须可见的上游来源、作者署名、固定 commit、修改范围、许可证与第三方声明保留要求写入随包分发的 README；独立 NOTICE 和 LICENSE.JOE-NEXT 仍保留在源码仓库。

最终构建 CI 已检查 ZIP 内 README 和 LICENSE 的实际内容；最终 Halo 运行 CI 在 Thymeleaf 缓存开启条件下通过。当前可进入后续功能开发/独立发布审批，但本次没有修改 main、没有 merge，也没有创建 Release。

## 2. 主题身份与源码边界

- Halo 主题 ID：theme-joe-neo；显示名：Joe Neo；版本：1.7.0。
- 上游基线：acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd。
- 设置标识：theme-joe-neo-setting；ConfigMap 标识：theme-joe-neo-configMap。
- 资源 base：/themes/theme-joe-neo。
- 保留 Astro 构建与 Halo Thymeleaf 运行时 fragments；不以编译期 slot/include 替换运行时 fragments。
- Halo 原生评论；不引入 Waline；不迁移旧 Joe6 配置，不恢复 Joe3/Joe6 旧组件兼容层。

## 3. 许可与包内声明

- 根 LICENSE 与 LICENSE.JOE-NEXT Blob SHA 相同，均为 CC BY-NC-SA 4.0 许可文本。
- 默认 Halo ZIP 包含根 LICENSE 和 README.md；默认 CLI 不自动包含独立 NOTICE。
- README 的 Distribution notices 段落明确列出 Joe Next 项目链接、固定 commit、Handsome&Jevon 署名、修改范围、CC BY-NC-SA 4.0 和第三方资产/依赖可能有独立声明的提示。
- 源码仓库继续保留完整 NOTICE 与 LICENSE.JOE-NEXT。
- CI 已对解压 ZIP 中 README 与 LICENSE 做字符串断言，确保上游署名及第三方声明提示、许可文本进入安装包。

**范围限制：** 这项检查确认已知上游来源/许可声明在包内可见，不构成完整 SBOM、所有图像/字体/图标/依赖许可证逐项清点或法律意见。项目所有者此前已明确其来源及授权核实由本人完成，本报告不重新判断该授权范围。

## 4. 构建与 Halo 运行验收

### 4.1 双次 clean build

- Actions：[#53107063615](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615)
- Artifact：[#18388926940](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615/artifacts/18388926940)
- frozen-lockfile 安装、Astro/UI plugin 类型检查、单元测试通过。
- 两次 clean build 的 templates/、ui-plugin/dist/、解压 ZIP 文件路径与 SHA-256 清单一致。
- ZIP：dist/theme-joe-neo-1.7.0.zip。
- ZIP SHA-256：d936b175c5e6287e815109604c64de5dbf43b2f6ef054058db69d832436d7394。

### 4.2 Halo 2.28.1，Thymeleaf 缓存开启

- Actions：[#53107011779](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779)
- Artifact：[#18389110625](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779/artifacts/18389110625)
- 环境设置：SPRING_THYMELEAF_CACHE=true。
- 主题安装/激活、主题设置保存与恢复、18 个正常页面 HTTP 200、missing route HTTP 404（预期）通过。
- PluginLinks RSS、搜索、收藏/取消收藏、点赞、匿名评论通过；5 个固定插件下载及 SHA256 校验通过。
- themeAssetFailures: []、sameOriginHttpFailures: []、pageErrors: []。
- 保留一次点赞请求 net::ERR_ABORTED 诊断；同一 POST 已收到 HTTP 200，业务断言 requestAccepted=true。两条 console 404 是预期 missing-route 访问。

## 5. 分支与改动范围

Git tree 使用完整递归树比较（两端均 truncated=false）：

- main：1aab40d8540a4d30103ca6a4f3e3b01bd29d9eaa。
- 审计分支基线 HEAD（审计开始时）：51b2c3664d106ab57770912f984e976941e94299。
- 对比结果：485 个新增文件、2 个修改文件、0 个删除文件。
- 变更主要包括 Joe Next 固定源码快照、主题配置/资源、Astro integrations、UI plugin、构建与测试脚本、CI、项目审计文档。
- GitHub compare 显示审计分支领先当时 main 190 个提交、落后 0 个提交；Git tree 文件差异是更可靠的完整文件清单统计。
- 最终审计期间仅在 phase-4/source-integration-plan 增加 README/CI/审计文档提交；main 未改动。

## 6. 已知诊断与未覆盖范围

1. 点赞 POST 的浏览器日志仍会记录一次 net::ERR_ABORTED，但对应 HTTP 200 和业务断言成功；不宣称网络事件完全无异常。
2. 两条 console 404 来自专门的 missing-route 测试。
3. 本次不证明所有 Thymeleaf 语法组合都已形式化无损，也不覆盖所有浏览器、插件版本、反向代理或生产缓存组合。
4. 本次不是完整第三方资产/依赖 SBOM 或逐项法律审查。
5. 未执行生产 Halo 部署、主题市场发布、GitHub Release 或 main 合并。

## 7. 最终状态

- Phase A：完成。
- Phase B：核心主题身份隔离完成。
- Phase C：模板与资源边界静态审计完成，保留形式化证明边界。
- Phase D：frozen install/check/test/build、双次 clean build、ZIP 声明检查通过。
- Phase E：Halo 2.28.1 cache-enabled 安装与运行回归通过。
- Phase F：最终审计通过；等待后续功能开发完成及用户明确的合并/发布指令。

**最终决定：可以继续在独立开发分支推进 Joe Neo 功能开发；当前不合并 main、不发布正式版本。**
