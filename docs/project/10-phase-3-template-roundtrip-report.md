# Joe Neo 阶段 3：官方 Halo Vite 插件模板 round-trip 验证报告

- 日期：2027-01-01
- 验证分支：`phase-3/template-roundtrip`
- 源仓库：`oceansuc/oceansuc-halo-theme-joe6`
- 源基线：`b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61`
- 插件仓库：`halo-sigs/vite-plugin-halo-theme`
- 插件 tag：`v1.0.3`（checkout commit `9afd98119c2058a3e27b9162093b34cb5e9d24b7`）
- Workflow run：[#2](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53003767942)
- 验证方式：直接调用插件 `parseTemplate(source) → generateTemplate(AST)`，未应用 include/slot 转换。

## 1. 结果摘要

**结论：未通过模板无损门禁。**

第二次有效执行结果：

| 项目 | 结果 |
|---|---:|
| 扫描 HTML 文件 | 60 |
| Joe6 Halo 主题模板 | 57 |
| 第三方内置 HTML | 3 |
| 全部字节完全一致 | 53 |
| 发生变化或输出截断 | 7 |
| Joe6 主题模板中发生变化 | 5 |
| 第三方 HTML 中发生变化 | 2 |

因此，Joe6 主题模板中只有 52/57 个通过字节级 round-trip；5 个主题模板出现明显输出截断，不能批准未经修改的官方插件直接处理全部模板。

## 2. 发生变化的文件

| 文件 | 源文件字节数 | round-trip 输出字节数 | 结果 |
|---|---:|---:|---|
| `templates/links.html` | 15,004 | 24 | 严重截断 |
| `templates/modules/config.html` | 16,874 | 93 | 严重截断 |
| `templates/modules/macro/speaker.html` | 3,248 | 54 | 严重截断 |
| `templates/modules/widgets/social.html` | 36,146 | 27 | 严重截断 |
| `templates/page_links.html` | 14,142 | 24 | 严重截断 |
| `templates/assets/lib/dplayer/web/dplayer.html` | 2,502 | 387 | 内容变化/截断 |
| `templates/assets/lib/dplayer/web/dplayer-source.html` | 2,466 | 387 | 内容变化/截断 |

以上文件源 SHA-256 和输出 SHA-256、逐文件源/输出快照及 unified diff 已由 workflow artifact 保存。第三方 DPlayer HTML 属于静态库资源，若迁移至 `public/assets/` 原样复制，可不经过模板 parser；但 5 个 Halo 主题模板属于必须保留的运行时模板，不能简单排除。

## 3. Diff 复核与已确认触发点

复核 workflow artifact 中的实际 round-trip 输出后，已确认 5 个主题模板的直接触发点：

| 文件 | 观察到的触发点 | 输出表现 |
|---|---|---|
| `templates/links.html` | inline JavaScript 中出现小于号表达式，parser 将 script 文本中的 `<` 当作标签起点 | 只剩 doctype 和 script 开标签 |
| `templates/page_links.html` | inline JavaScript 中出现小于号表达式 | 只剩 doctype 和 script 开标签 |
| `templates/modules/config.html` | inline JavaScript 中出现小于号表达式 | 只保留到 script 开始前的 HTML |
| `templates/modules/macro/speaker.html` | SVG 内嵌 XML processing instruction：`<?xml ...?>` | 输出在 XML 声明处停止 |
| `templates/modules/widgets/social.html` | 文件开头使用 Thymeleaf 注释：`<#-- ... -->` | 只保留该注释 |

两个 DPlayer 第三方 HTML 的问题同样来自 inline JavaScript 中的 `<` 表达式。实际 diff 表明，这不是空白格式变化，而是 parser 对非普通 HTML 内容的边界识别不足，最终导致大量后续内容丢失。

## 4. 重要实现观察

对插件 v1.0.3 的 parser 源码检查发现：

1. parser 没有对 HTML `script`/`style` raw-text 内容设置专门的扫描边界。
2. parser 会把遇到的 `<` 当作标签起始位置尝试解析。
3. parser 对未闭合元素的收尾逻辑在 EOF 时生成只有原始开标签的节点，未保留该节点内部 children；因此某些结构可能造成内容大幅丢失。
4. parser/generator 的设计目标不是字节级格式化器；但当前差异远超空白或标签规范化，属于内容丢失级别。

这些是源码层面的风险观察。要将具体每个文件的触发原因归因到某一条 parser 分支，仍需结合 artifact 中的 diff 做逐文件复核；本报告不把推测写成已证实的单一根因。

## 5. 对架构方案的影响

- **结论：官方插件 v1.0.3 原样处理全部 Joe6 Halo 模板的方案不通过。**
- 不得直接把全部现有模板迁入插件默认扫描路径并启用构建。
- 不得把运行时 fragment 放入 `src/partials/` 规避 parser，因为插件会跳过该目录，无法作为 Halo fragment 独立输出。
- 不得为迎合 parser 而修改现有 Thymeleaf 表达式、标签结构或 inline JavaScript。
- 保留 Vite 作为构建器的方向不变；下一步应评估两种受控方案：
  1. 为官方插件提出/维护最小 parser 修复（至少正确处理 script/style raw-text、EOF 未闭合节点和相关边界），然后用相同 57 个模板重新执行 round-trip；
  2. 若修复成本或兼容风险不可接受，保留 Vite，采用不对 Halo 运行时模板执行 parser/generator 重序列化的自定义集成方式。
- 在修复/替代方案通过完整模板验证前，不进入正式模板迁移，不移除原构建链。

## 6. 执行记录与测试质量说明

- Workflow run #1 曾报告 success，但脚本扩展名正则转义错误，扫描结果为 0 个文件；该次结果无效，不作为验收证据。
- 修正脚本后运行 #2，实际扫描 60 个 HTML 文件，报告 7 个变化，workflow 以 exit code 1 失败；这次才是有效结果。
- 本次仅验证 parser/compiler round-trip，不代表完整 Vite production build，也不代表 Halo 2.28.1 安装或页面运行测试。

## 7. 最小 parser 修复原型复测

在隔离 workflow 中对官方插件 v1.0.3 的 parser 做了最小原型修补，没有修改上游仓库，也没有改动 Joe6 原始模板：

1. 当栈顶元素为 `script` 或 `style` 时，将内容视为 raw text，直到对应结束标签。
2. 将 Thymeleaf 注释 `<#-- ... -->` 作为不透明注释节点保留。
3. 将 SVG 内嵌 XML processing instruction `<?xml ... ?>` 作为不透明文本保留。

复测记录：[Template round-trip with parser prototype](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53004043064)

| 项目 | 原版 parser | 最小修复原型 |
|---|---:|---:|
| HTML 文件扫描 | 60 | 60 |
| 字节完全一致 | 53 | 60 |
| 发生变化/截断 | 7 | 0 |
| workflow | failure（检测到差异） | success |

修复原型使全部 60 个 HTML（57 个 Joe6 主题模板 + 3 个第三方 HTML）实现字节级完全一致。说明本次发现的 7 个失败点可由上述三项边界处理修复。

## 8. 当前阶段结论与下一步

**结论更新：官方插件 v1.0.3 原样使用不通过；带最小 parser 兼容补丁的原型已通过当前 60 个 HTML 文件的字节级 round-trip。**

这仍然不是完整 Vite 构建验收。下一步需在独立试验分支完成：
- 将补丁整理成可审查、可维护的插件适配层或受控 fork，不直接修改 node_modules 中的临时文件作为最终方案。
- 构建最小 Vite fixture，验证官方插件 transformIndexHtml、MPA 入口、public/assets 复制、资源 URL 和 templates 输出。
- 核对所有 Halo Thymeleaf fragment 仍独立输出，且没有被 include/slot 转换。
- 对生成目录做完整文件清单和 SHA-256 比较。
- 最后再在 Halo 2.28.1 实例中安装并实际渲染关键页面。

在上述验证完成前，不宣称 Vite production build 或 Halo 2.28.1 兼容性通过，也不移除旧构建链。
