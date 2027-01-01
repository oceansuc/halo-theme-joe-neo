# Joe Neo 身份隔离阶段记录

- 日期：2027-01-01
- 分支：`phase-4/source-integration-plan`
- 源码基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 状态：**核心身份字段已修改；全仓遗留标识审计和运行时验证尚未完成**

## 1. 已完成的修改

| 文件 | 修改 |
|---|---|
| `theme.yaml` | 主题 ID 改为 `theme-joe-neo`；显示名称 Joe Neo；setting/configMap ID 独立；版本设为 1.0.0（Joe Neo 独立 SemVer）；仓库和问题地址指向 Joe Neo |
| `astro.config.mjs` | Astro 静态资源 base 改为 `/themes/theme-joe-neo` |
| `settings.yaml` | 设置对象名称和所有主题静态资源路径改为 Joe Neo |
| `package.json` | 根包名改为 `theme-joe-neo` |
| `ui-plugin/package.json` | UI 插件包名改为 `joe-neo-author-context` |
| `ui-plugin/src/index.ts` | 注册组件名改为 `JoeNeoAuthorWeather` |
| `annotation-setting.yaml` | 对应的 Halo 注解组件引用同步改名 |
| `ui-plugin/src/AuthorWeather.vue` | 作者天气城市缓存 key 改为 `joe-neo:author-city`，避免与旧主题共享本地缓存命名空间 |
| `README.md` | 新建 Joe Neo 项目说明和构建说明 |
| `NOTICE` | 新建上游来源、署名、固定 commit 和改动说明 |

## 2. 重要边界

- `LICENSE.JOE-NEXT` 保留，不将继承代码的许可条件替换为 Joe Neo 自定义许可。
- README 和 NOTICE 中出现 Joe Next 是有意保留的来源及署名说明，不属于遗留安装身份。
- 没有迁移 Joe6 旧配置。
- 没有修改视觉布局或业务功能。
- `pnpm-lock.yaml` 未修改；根包名和 UI 子包名不作为锁文件 importer key，后续仍须通过 frozen-lockfile 安装验证。
- `theme.yaml` 中的作者显示为仓库所有者 `oceansuc`，站点链接为项目所有者既有站点 `https://disue.com`。

## 3. 已完成的静态核对

以下关键文件已重新读取并确认不再包含 Joe Next 安装标识：

- `theme.yaml`
- `package.json`
- `astro.config.mjs`
- `settings.yaml`
- `annotation-setting.yaml`
- `ui-plugin/package.json`
- `ui-plugin/src/index.ts`
- `ui-plugin/src/AuthorWeather.vue`

这些文件的检查结果为：旧标识命中数均为 0。README 和 NOTICE 中保留的 Joe Next 字样均为上游归属说明。

## 4. 尚未完成的验收

本记录不代表 Phase B 已通过完整验收。还需要：

1. 扫描其余源码、构建脚本、CI、模板及生成资源中的硬编码主题 ID、作者/演示站链接和上游品牌字样。
2. 检查是否存在由主题 ID 变化影响的静态资源 URL、模板引用或 UI 插件注册引用。
3. 执行 `pnpm install --frozen-lockfile`、`pnpm check`、`pnpm test` 和完整生产构建。
4. 检查生成的 Halo ZIP 根目录、主题 ID、资源路径和插件组件注入。
5. 在 Halo 2.28.1 上重新验证安装、启用、设置保存和作者天气注解组件。

以上检查未执行前，不得把身份隔离标记为完成，也不得发布安装包。


## 5. 全仓审计推进记录（2027-01-01）

已读取该分支最新 Git tree（commit `38a7152d52d384960ee5da37d192df4748d71c07`），GitHub 返回 `truncated: false`，确认仓库树清单完整。清单覆盖 `.github/workflows/`、`docs/`、`fixtures/`、`integrations/`、`public/`、`scripts/`、`src/`、`templates/`、`tests/`、`ui-plugin/` 及根配置文件。

本轮重新读取并检查了以下文件：`.github/workflows/phase-4-import-joe-next.yml`、`package.json`、`astro.config.mjs`、`theme.yaml`、`settings.yaml`、`annotation-setting.yaml`、`ui-plugin/package.json`、`ui-plugin/src/index.ts`、`.gitignore`、`pnpm-workspace.yaml`、`SOURCE-BASELINE.txt`。

### 本轮发现

- 上述主题配置、包名和资源 base 关键文件中未发现 `theme-joe-next`、`JoeNext`、`joe-next`、`xhhao.com` 等旧安装标识。
- `SOURCE-BASELINE.txt`、NOTICE、上游文档和上游测试目录保留 Joe Next 来源信息是有意的。
- `.github/workflows/phase-4-import-joe-next.yml` 是早期源码导入工作流，不是构建/测试工作流；其步骤会在现有 `src/`、`public/`、`templates/`、`ui-plugin/` 路径存在时主动拒绝覆盖。因此它不能用于当前源码的构建验证，也不能视为成功执行。
- 根 `package.json` 的验证命令已确认：`pnpm check`、`pnpm test`、`pnpm build`；生产构建会运行 Astro、UI 插件构建和 Halo theme-package 打包。

### 当前限制与结论

Git tree 清单已完整取得，但本轮 GitHub 文件读取接口未提供对该分支全部 blob 的批量内容扫描/仓库 checkout 能力；因此尚未逐一读取 `src/`、`public/`、`templates/`、`integrations/`、`scripts/` 和所有工作流的内容，不能宣称全仓遗留标识审计通过。

同样，当前可用连接没有可执行仓库 shell 的 runner，也没有可用的 workflow-dispatch 操作。此前对当前分支 HEAD 的 push 事件查询没有返回 workflow run。故本轮未执行、也不能伪称通过以下命令：

- `pnpm install --frozen-lockfile`
- `pnpm check`
- `pnpm test`
- `pnpm build`
- Halo 2.28.1 安装、启用、页面渲染及交互回归

**阶段状态保持未完成。** 需要在可执行该分支代码的 CI runner/checkout 环境中完成逐文件扫描与上述构建、测试及 Halo 运行验证；取得实际日志和安装包检查结果后，才能更新为通过。未修改 `main`，未发布安装包。


## Phase 5 补充决策

Joe6 是 Joe Neo 的权威视觉设计参考；Joe Next 仍是工程源码基础。Phase 5 通过设计 token、页面样式和交互逐项适配 Joe6 视觉，不合并两套源码。Joe Neo 产品版本目标为 v1.0.0；不迁移旧 Joe6 配置、不恢复 Joe3/Joe6 旧自定义组件兼容层、不引入 Waline。
