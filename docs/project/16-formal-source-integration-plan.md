# Joe Neo 正式源码接入实施方案

- 制定日期：2027-01-01
- 目标分支：`phase-4/source-integration-plan`
- 源码基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- Halo 验收目标：`2.28.1`
- 状态：**Phase A 完成；Phase B 核心身份隔离已完成关键配置修改，源码身份扫描已覆盖 272 个文件；Phase C 静态边界核对完成；Phase D install/check/test/build/主题包检查通过；Phase E Halo 2.28.1 CI 运行回归通过。完整证据见 [Phase 4 Halo 回归报告](./19-phase-4-halo-2.28.1-runtime-regression.md)**
- 前置说明：项目所有者已明确表示源码来源及授权核实已自行完成，本方案不重复开展该项核实。实际接入时仍应按所有者确认的许可条件保留必要的 LICENSE、NOTICE、署名及修改说明。

## 1. 接入目标

以固定版本 Joe Next 为主要实现基础，将其正式纳入独立的 Joe Neo 主题工程。接入是工程迁移与产品化，不是简单改名或直接发布上游 ZIP。

本阶段只建立可执行的接入顺序和验收边界。源码导入必须在独立分支完成，经过构建、Halo 运行时及回归验证后，才考虑合并到主开发分支。

## 2. 已锁定的工程约束

1. **固定上游基线**：只从 `5bf5f47084e261b5de438d124fb7f7a82641dddd` 导入；不使用上游浮动分支或最新提交替代该基线。
2. **Astro 构建作为当前已验证路径**：保留 Joe Next 已通过的完整 Astro 生产构建。官方 Halo Vite 插件的 parser adapter 和最小 Vite fixture 是独立验证成果，不将该插件未经适配地叠加到 Astro 构建链。
3. **保留 Halo Thymeleaf 运行时**：保留 Halo 运行时需要独立输出的模板与 fragment。不得把运行时 fragment 改成 Astro 编译期 slot/include，也不得改变 `th:replace`、`th:insert`、`th:if`、`th:text` 等属性的运行时语义。
4. **保留现有视觉设计**：第一轮只做工程接入、品牌标识和 Halo 主题身份隔离，不顺手重做布局、配色、交互或组件。
5. **Joe Neo 独立身份**：主题名称、主题元数据、配置 ID、ConfigMap/Setting 标识、版本号、README、安装包及发布工作流必须归属 Joe Neo；不得遗留上游主题的安装身份。
6. **不迁移旧 Joe6 配置**：采用全新主题安装，不导入旧 Joe6 配置或 ConfigMap。
7. **评论方案**：保留 Halo 原生评论；不引入 Waline。
8. **旧文章组件**：不恢复 Joe3/Joe6 的旧组件兼容层；保留 Halo 原生 HTML、图片、表格、代码块等内容渲染。
9. **构建产物策略**：LESS/JS 源文件为维护入口；构建生成 min 文件；CI 只构建、测试并上传安装包，不自动回推生成产物。

## 3. 目录接入策略

Joe Next 源码以主题工程根目录为目标，不长期嵌套在 `vendor/theme-joe-next/` 中，以避免 Halo 主题打包时出现双层目录和主题元数据识别问题。

导入时按以下规则处理根目录冲突：

| 路径 | 接入策略 |
|---|---|
| `src/` | 按固定上游快照导入；后续 Joe Neo 修改在此进行 |
| `public/` | 按固定上游快照导入；首轮不随意删改资源 |
| `templates/` | 作为 Astro 构建输出；不得手工编辑构建生成文件 |
| `theme.yaml`、`settings.yaml`、`annotation-setting.yaml` | 导入后核对并改为 Joe Neo 独立身份，逐项验证 Halo 2.28.1 |
| `astro.config.mjs`、`tsconfig.json`、`package.json`、锁文件 | 先保留固定基线，再按 Joe Neo 需要做最小改动；每次依赖变更同步锁文件 |
| `.github/` | 与 Joe Neo 现有 Actions 合并；不覆盖现有验证工作流 |
| `scripts/` | 合并目录并保留现有验证脚本；主题运行脚本与项目验证脚本分开命名 |
| `tests/` | 合并目录；区分上游主题测试、Joe Neo 测试和 Halo 集成测试，不覆盖现有测试 |
| `docs/` | 保留 Joe Neo 项目文档，将上游文档作为来源材料选择性整合，不覆盖项目决策文件 |
| `README.md` | 新建/改写为 Joe Neo 项目说明，同时保留必要的上游来源与署名信息 |
| `LICENSE`、`NOTICE` | 按所有者已核实的授权结论及实际继承范围落地；不得直接用 Joe Neo 自定义许可证覆盖上游继承代码的适用条件 |

任何路径发生内容冲突时，先保留两侧文件并在接入提交中明确处理；禁止用整目录覆盖的方式解决冲突。

## 4. 分阶段执行

### Phase A — 固定源码快照导入

**状态：已完成。** 固定 commit 的 438 个选定文件均已在目标分支核对：436 个原有文件 SHA 与上游一致，另补齐 `nodemon.json` 和 `pnpm-workspace.yaml`；无缺失、无内容冲突。

- 建立独立的源码接入工作分支。
- 导入指定 commit 的主题源码和必要配置。
- 记录上游仓库 URL、完整 commit SHA、导入日期和导入方式。
- 保留上游源文件的目录结构与文件内容；不在同一个提交中进行大规模功能重写。
- 将现有项目验证 harness 与导入主题工程合并，确保原有测试仍可运行。

**验收：** 文件清单与固定上游快照可对照；无意外删文件；原有验证脚本仍可执行；Joe Neo 项目文档未丢失。

### Phase B — Joe Neo 身份隔离

- 统一主题名称、元数据、安装标识和资源 base。
- 检查主题设置 ID、ConfigMap ID、插件扩展点和默认值。
- 清理上游演示站地址、作者个人链接、仓库链接和不属于 Joe Neo 的品牌标识。
- 保留应有的上游版权与来源声明。
- 不迁移 Joe6 历史配置。

**验收：** Halo 2.28.1 中识别为独立 Joe Neo 主题；安装、启用、设置保存及前台生效通过；不存在旧主题身份冲突。

### Phase C — 模板与资源边界检查

**状态：源码与资源边界核对完成，构建及 Halo 2.28.1 运行回归已通过；未将其扩大解释为对所有 Thymeleaf 语法组合的形式化证明。** 静态审计详见 [Phase C 静态审计记录](./18-phase-4-template-resource-boundary-audit.md)。已恢复 Astro 配置所需 integrations 和维护脚本，修正测试路径及 4 处 Joe Next 运行时身份残留；57 个唯一 settings 资源路径均存在，4 个自定义页面源文件与映射对应，20 个 Astro 页面入口已核对。Halo fragment、Halo comment、inline JavaScript、`th:utext` 等关键结构经源码核对，并由实际构建及 Halo 2.28.1 页面运行回归补充验证。

- 保留所有 Halo Thymeleaf 运行时 fragment 的独立文件和引用关系。
- 检查 Astro 页面入口与模板输出映射。
- 检查 `public/` 资源原样复制和主题资源 URL。
- 检查模板中所有 Thymeleaf 表达式、注释、内联脚本及 HTML 特殊结构。
- 不引入构建期 include/slot 替代 Halo fragment。
- 对上游文件的改动逐项记录，避免无关格式化或批量重写。

**验收：** 模板 parser round-trip、页面入口、fragment、资源复制和资源路径检查通过；Halo 模板语义无损。

### Phase D — 构建、打包和 CI

**状态：通过（2027-01-01，Actions #53106402786、#53107063615）。** frozen-lockfile 安装、Astro/UI plugin 类型检查、单元测试均通过。连续执行两次独立构建，比较 templates/、ui-plugin/dist/ 及解压后安装包的文件路径与 SHA-256，三组比较全部一致。最终包还通过 README 上游署名、固定来源 commit、修改说明及第三方声明保留要求检查。最新构建 Artifact：[#18388926940](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107063615/artifacts/18388926940)。

- 固定 Node/pnpm/Astro 依赖版本。
- 执行 clean install、类型检查、单元测试、Astro build。
- 运行两次独立 clean build，比较模板和安装包文件清单及 SHA-256。
- 运行 Halo Theme Package CLI 并检查 ZIP 根目录结构。
- CI 上传构建产物，不向源分支回推 min 文件或其他生成产物。

**验收结果：通过。** 两次构建输出的模板、UI 插件文件和最终 ZIP 解压内容清单及 SHA-256 完全一致；最终包包含 Joe Neo `theme.yaml`、模板入口、LICENSE 和 UI 插件构建产物。

### Phase E — Halo 2.28.1 回归

**状态：通过（2027-01-01，Actions #53107011779）。** 最新回归在 Halo 2.28.1 且 SPRING_THYMELEAF_CACHE=true 条件下执行。主题安装/激活、设置保存与恢复、18 个页面入口、四个自定义页面、插件模板/fallback、RSS、搜索、收藏/取消收藏、点赞及匿名评论均通过。点赞请求仍保留一次 net::ERR_ABORTED 生命周期诊断；对应 POST HTTP 200、requestAccepted=true。两条 console 404 均为预期 missing-route 测试。Artifact：[#18389110625](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53107011779/artifacts/18389110625)。

以真实临时 Halo 实例为准，至少覆盖：

- 安装、启用、主题设置保存与前台生效。
- 首页、文章、归档、分类、标签、作者、独立页面及 404。
- PluginLinks、PluginMoments、PluginPhotos 的主题覆盖模板和 JAR fallback。
- RSS 启用、刷新、公开读取和朋友圈页面显示。
- 搜索、收藏/取消收藏、Halo 点赞、匿名评论。
- Halo Thymeleaf 缓存开启时的页面渲染。
- 浏览器 console、pageerror、failed request、主题资源和同源 HTTP 失败检查。

点赞的既有 `net::ERR_ABORTED` 诊断项继续单独记录；不得把一次 HTTP 200 的业务成功夸大为网络生命周期完全无异常。

**验收：** 所有核心业务断言通过；任何保留诊断项在报告中如实列出。

### Phase F — 发布准备与最终审计

**状态：最终审计通过（2027-01-01）；不代表已发布或已合并。**

- Joe Neo README 已包含上游项目、固定 commit、Handsome&Jevon 署名、修改范围、CC BY-NC-SA 4.0 许可说明及第三方资产/依赖 NOTICE 保留要求。
- 根 LICENSE 随默认 Halo ZIP 分发；其内容与源码仓库保留的 LICENSE.JOE-NEXT 相同。独立 NOTICE 文件继续保留在源码仓库；因默认 CLI 不收录该文件，必要的上游归属和修改说明已写入随包分发的 README。
- CI 检查最终 ZIP 内 README 和 LICENSE，验证署名、第三方声明及许可文本实际进入安装包。
- 两次 clean build 可重复性检查通过；Halo 2.28.1 + Thymeleaf cache enabled 的最终包安装和运行回归通过。
- 形成逐文件范围统计、发布前审计报告和测试证据索引，详见 [Phase F 最终审计报告](./20-phase-4-final-audit.md)。

**验收：工程接入与发布包准备门禁通过。** 尚未执行 main 合并、正式发布或商业用途授权判断；本报告不替代针对所有第三方资产/依赖的完整 SBOM 或逐项法律审查。

## 5. 本次已通过的测试基线

以下结果可作为接入后的对照基线，不需要重新发明测试方案：

- Joe Next 固定 commit 的 Astro 构建已通过；Joe Neo 两次独立 clean build 的模板、UI 插件和安装包内容清单与 SHA-256 对比通过。
- 页面模板 parser round-trip：20/20。
- `public/` 资源原样复制：118/118。
- 构建资源路径检查：无缺失。
- Halo 2.28.1 标准主题包及 Thymeleaf cache enabled 运行验证已通过。
- 插件覆盖模板、JAR fallback、RSS、真实主题设置、搜索、收藏、点赞及匿名评论已有成功基线。
- 点赞网络取消事件保留为独立诊断，不影响已确认的单次 POST 与 HTTP 200 业务断言。

正式接入后仍须在 Joe Neo 身份和最终安装包上重新执行关键验收；上游基线的通过结果不能代替最终产品验收。

## 6. 本阶段不做的事

- 不修改 `main`。
- 不把 Joe Next 上游浮动分支合并进来。
- 不同时重写 Astro、模板、CSS 和交互。
- 不迁移 Joe6 的旧配置或旧组件兼容层。
- 不移除 Halo 原生评论或引入 Waline。
- 不以构建期 slot/include 替代 Halo Thymeleaf fragment。
- 不让 CI 自动提交生成的 min 文件。
- 不在未通过完整构建与 Halo 回归前发布主题 ZIP。

## 7. 当前执行状态

- Phase A：固定源码快照导入完成并复核。
- Phase B：主题元数据、设置 ID、资源 base、Node 包名、UI 插件组件标识和作者天气本地存储命名空间已修改；源码/样式旧标识扫描覆盖 272 个文件，发现的运行时残留已修正。
- Phase C：恢复 Astro 配置所需的 4 个 integration 文件及维护脚本，修正测试路径和 4 处运行时旧标识；57 个唯一 settings 资源路径、4 个自定义页面源文件、20 个页面入口及映射已核对。Astro 输出目录、public 资源和 UI plugin 输出边界已静态核对；补齐默认主题 ZIP 会遗漏的根 LICENSE。构建、UI plugin 产物生成、主题包内容检查和 Halo 2.28.1 页面运行均已通过；未声称对所有 Thymeleaf 语法组合完成形式化无损证明。
- Phase D：frozen-lockfile 安装、类型检查、单元测试、两次独立 clean build、模板/UI plugin/安装包内容 SHA-256 一致性比较及 ZIP 内 README/LICENSE 声明检查全部通过（Actions #53107063615）。
- Phase E：Halo 2.28.1 临时实例在 Thymeleaf cache enabled 条件下安装与运行回归通过（Actions #53107011779）；证据和诊断边界见 [报告 19](./19-phase-4-halo-2.28.1-runtime-regression.md)。
- Phase C 静态核对已完成；其模板 round-trip 的专项无损断言与构建产物细节仍以实际 build/运行验证结果为准，不扩大为对所有 Thymeleaf 语法组合的形式化证明。
- Phase F：最终审计通过；包内 README/LICENSE 声明、构建可重复性、Halo 2.28.1 cache-enabled 运行回归、分支状态和文档证据均已核对。完整报告见 [报告 20](./20-phase-4-final-audit.md)。未修改 main、未 merge、未发布。
