# Joe Neo 身份隔离阶段记录

- 日期：2027-01-01
- 分支：`phase-4/source-integration-plan`
- 源码基线：`acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 状态：**核心身份字段已修改；全仓遗留标识审计和运行时验证尚未完成**

## 1. 已完成的修改

| 文件 | 修改 |
|---|---|
| `theme.yaml` | 主题 ID 改为 `theme-joe-neo`；显示名称 Joe Neo；setting/configMap ID 独立；版本设为 1.7.0；仓库和问题地址指向 Joe Neo |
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
