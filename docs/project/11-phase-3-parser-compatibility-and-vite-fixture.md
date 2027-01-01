# Joe Neo 阶段 3：Parser 兼容适配与最小 Vite fixture 验证

- 日期：2027-01-01
- 验证分支：`phase-3/template-roundtrip`
- 官方插件：`halo-sigs/vite-plugin-halo-theme@v1.0.3`
- 插件 commit：`9afd98119c2058a3e27b9162093b34cb5e9d24b7`
- 插件包管理器：pnpm 10.33.0
- 官方插件构建入口：`vp pack`
- fixture 构建入口：Vite Plus `vp build`
- 最终 CI：[run #10](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53065725462)

## 1. Parser 适配方案

- 适配脚本：`scripts/apply-plugin-parser-compat.mjs`

采用隔离 CI 适配，不修改官方上游仓库，也不在 Joe Neo 根工程引入额外 patch 工具：

1. CI checkout 官方插件固定 tag v1.0.3。
2. 补丁脚本校验插件版本、commit 和 parser/generator 源文件指纹。
3. 对 parser 与 generator 应用受控补丁；重复运行会识别已应用状态，不重复插入。
4. 对版本、源码指纹、补丁状态不匹配的情况明确失败退出。
5. 使用官方 pnpm lockfile 安装依赖，并通过官方 `vp pack` 构建 `dist/index.mjs`。
6. 不使用 patch-package 或 pnpm patchedDependencies，不修改官方仓库，也不把补丁依赖带入 Joe Neo 根工程。

补丁覆盖：
- `script` / `style` raw-text 边界。
- Thymeleaf 注释 `<#-- ... -->`。
- XML processing instruction `<?xml ... ?>`。
- EOF 未闭合元素的 children 保留，避免 generator 丢弃子节点。

## 2. 独立 parser 测试

独立测试脚本：`scripts/parser-compat.test.mts`

| 测试范围 | 结果 |
|---|---|
| script raw text | PASS |
| style raw text | PASS |
| Thymeleaf 注释 | PASS |
| XML processing instruction | PASS |
| 嵌套未闭合标签及 EOF children | PASS |
| 普通 HTML、属性、自闭合标签 | PASS |
| 普通 HTML 注释与混合文本 | PASS |
| 合计 | **7/7** |

CI 同时连续运行补丁脚本两次，第二次执行成功，验证重复执行保护有效。

## 3. 60 个模板字节级 round-trip

使用 Joe6 基线 commit `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`：

| 项目 | 结果 |
|---|---:|
| 扫描 HTML 文件 | 60 |
| Joe6 Halo 模板 | 57 |
| 第三方 DPlayer HTML | 3 |
| 字节级完全一致 | **60/60** |
| 发生变化或截断 | **0** |

比较源文件与 parser/generator round-trip 输出的字节数和 SHA-256，60 个文件全部一致。

## 4. 官方插件构建与最小 Vite fixture

依照官方项目实际配置执行：
- pnpm 10.33.0，`pnpm install --frozen-lockfile`。
- 官方插件 `pnpm build`，实际执行 `vp pack`，成功生成 `dist/index.mjs` 和类型声明。
- 在官方仓库现有 workspace example 中运行隔离 fixture，避免在 Joe Neo 根工程引入新的依赖管理体系。

Fixture 验证结果：

| 检查项 | 结果 |
|---|---|
| MPA：`index.html`、`archives.html` | PASS |
| Thymeleaf fragment 独立输出到 `templates/fragments/header.html` | PASS |
| `th:replace` 和 `th:fragment` 原样保留 | PASS |
| `public/assets` 复制且 sentinel 文件字节一致 | PASS |
| CSS/JS 打包与 `/themes/joe-neo-fixture/assets/` 资源路径 | PASS |
| 合计 | **5/5** |

实际构建输出包含：
- `templates/index.html`
- `templates/archives.html`
- `templates/fragments/header.html`
- `templates/assets/*.css`
- `templates/assets/*.js`

本次也确认了官方插件会保留 fragment 的嵌套目录结构，不会将其扁平化为文件名。

## 5. 阶段结论

**当前隔离试验门禁通过：parser 补丁、独立测试、60 文件 round-trip、官方插件构建、最小 MPA/fragment/assets/resource-path fixture 均通过。**

但本结论只覆盖固定版本插件和最小 fixture，不代表：
- Joe Next 正式源码已导入或完成构建。
- 全部 Joe Neo 模板和资源已完成生产构建迁移。
- Halo 2.28.1 已安装成功或实际页面渲染通过。
- 旧构建链可以删除。

## 6. 后续边界

- 保持当前分支作为隔离试验分支。
- 不修改 `main`。
- 不导入 Joe Next 正式源码。
- 不删除旧构建链。
- 下一阶段应先将本次 fixture 扩展到更完整的模板入口与资源目录，检查所有实际模板输出和构建可重复性；之后才进入 Halo 2.28.1 安装及页面渲染验证。
