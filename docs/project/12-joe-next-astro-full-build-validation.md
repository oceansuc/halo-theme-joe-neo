# Joe Neo 阶段 3：Joe Next 全量 Astro 构建验证

- 日期：2027-01-01
- 隔离分支：`phase-3/template-roundtrip`
- Joe Next 源码仓库：`acanyo/theme-joe-next`
- 固定源码 commit：`5bf5f47084e261b5de438d124fb7f7a82641dddd`
- 对应源码 tree：`2fe9c6b8c9a9a955d5621b9de01b54a1d17f2556`
- Node.js：22.23.4
- pnpm：10.26.0
- Astro：7.4.2
- CI：[run #1](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53066208717)
- Artifact：`joe-next-full-astro-build`（8,141,068 bytes，保留 30 天）

## 1. 验证边界

本次没有将 Joe Next 源码复制进 Joe Neo 仓库。CI 在临时目录检出固定 commit，安装依赖、执行原仓库构建和检查，并对生成的 `templates/` 与主题 ZIP 进行验证。

未修改：
- Joe Next 上游仓库。
- Joe Neo `main`。
- Joe Neo 旧构建链。
- Joe Neo 正式主题源码（尚未导入）。

## 2. 实际构建方式与架构发现

Joe Next 使用 Astro 7.4.2，`astro.config.mjs` 指定：
- `outDir: ./templates`
- `base: /themes/theme-joe-next`
- `build.format: file`
- 自定义 `thymeleaf-tags`、`module-preload` Astro integrations
- Vite 子配置用于 CSS cascade layers、Iconify 虚拟模块等

Joe Next 的 20 个页面入口均为 `.astro`，不是官方 Halo Vite 插件所扫描的 `.html`。

官方 `@halo-dev/vite-plugin-halo-theme@1.0.3` 的 `config()` 会固定设置 Vite `root=src`、`outDir=templates`、`publicDir=public`、`base` 和 `rollupOptions.input`；插件只递归扫描 `.html`，并跳过 `src/partials/`。将其直接注入 Joe Next 的 Astro Vite 配置会覆盖 Astro 自身的构建配置，且无法把 `.astro` 页面作为插件 HTML 入口处理。

**因此本次全量构建使用 Joe Next 原生 Astro 构建链，没有将 Halo Vite 插件强行嵌入 Astro。** 之前的 Halo Vite 插件 parser 适配、60 文件 round-trip 和最小 Vite fixture 仍然是独立的插件兼容性试验，不等同于 Joe Next 的真实构建。

这构成阶段 2「Vite + 官方 Halo Vite 插件」方案与 Joe Next 主源码基础之间的架构适配问题。进入正式 Joe Neo 源码迁移前，应对阶段 2 架构作一次明确修订：保留 Joe Next Astro 构建链作为主构建路径，还是另行评估可兼容 Astro 的 Halo 模板集成方式；不能直接叠加两套构建配置。

## 3. CI 执行结果

以下命令全部成功：
1. `pnpm install --frozen-lockfile`
2. `pnpm check`
3. `pnpm test`
4. `pnpm build`
5. `pnpm qa:size`

`pnpm build` 实际执行：
- `astro build`
- `pnpm build:ui`
- `theme-package`

最终生成 `dist/theme-joe-next-1.0.5.zip`，大小 4,139,976 bytes（约 3.95 MB）。

## 4. 页面入口与模板输出

| 检查项 | 结果 |
|---|---:|
| `src/pages` 页面入口 | 20 |
| `templates` 对应 HTML 输出 | 20 |
| 缺失输出 | 0 |
| Thymeleaf 后处理 | 20 个模板全部处理 |
| module preload 后处理 | 20 个模板全部处理 |

完整页面输出：
- `archives.html`
- `author.html`
- `categories.html`
- `category.html`
- `equipments.html`
- `error/404.html`
- `index.html`
- `layout.html`
- `links.html`
- `moment.html`
- `moments.html`
- `page.html`
- `page_about.html`
- `page_friends.html`
- `page_leaving.html`
- `page_links.html`
- `photos.html`
- `post.html`
- `tag.html`
- `tags.html`

`layout.html` 保留了 Thymeleaf `th:fragment` 与 `th:replace`，符合 Halo 插件页面复用布局的运行时 fragment 需求。

## 5. public 资源与生成资源

| 检查项 | 结果 |
|---|---:|
| `public/` 源文件 | 118 |
| 原样复制 | 118/118 |
| 缺失 | 0 |
| 字节变化 | 0 |
| `templates/assets/` 生成资源总数 | 189 |
| JavaScript | 60 |
| CSS | 18 |
| 无法解析的 `/themes/theme-joe-next/` 资源引用 | 0 |

静态资源通过 SHA-256 对比源文件与构建输出，118 个文件全部一致。

主题 ZIP 包含 `theme.yaml`、`templates/index.html` 和 `templates/layout.html`。

## 6. 体积预算与告警

`pnpm qa:size` 全部通过：
- CSS gzip 预算：48 KB/页。
- JS gzip 预算：40 KB/页。
- 主题包预算：6144 KB。

构建过程中 Vite 对第三方 `vconsole.min.js` 的直接 `eval` 给出安全/压缩告警；本次构建成功，该告警应登记到后续第三方依赖安全审计，不在本轮构建验证中擅自修改依赖。

## 7. 阶段结论

**Joe Next 固定源码基线的完整 Astro 构建、全部页面入口输出、Thymeleaf fragment 保留、public 资源字节级复制、资源路径、UI 插件构建、主题 ZIP 打包和体积预算检查均通过。**

这不代表：
- Halo 2.28.1 已安装该主题。
- Halo 2.28.1 页面渲染或主题设置已通过。
- 评论、插件页面、Finder 数据、图片缩略图和运行时 URL 已通过真实站点测试。
- Joe Neo 正式源码已迁移。

## 8. 下一步

下一阶段进入隔离 Halo 2.28.1 集成验证：
1. 使用临时 Halo 2.28.1 环境，不接触用户生产站点。
2. 安装本次生成的 Joe Next 主题 ZIP，启用主题。
3. 验证初始化、首页、文章、归档、分类、标签、作者、扩展页面、404 和插件布局。
4. 检查 Thymeleaf 错误、服务端异常、浏览器控制台和资源请求。
5. 验证 Halo 主题设置读取/保存及 Halo 原生评论入口。

测试成功后再决定正式 Joe Neo 项目如何修订阶段 2 的构建架构。
