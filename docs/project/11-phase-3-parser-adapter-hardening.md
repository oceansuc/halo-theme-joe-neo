# Joe Neo 阶段 3：Halo 官方 Vite Parser 适配器固化与最小构建验证

- 日期：2027-01-01
- 隔离分支：phase-3/parser-adapter-hardening
- 基线分支：main
- 官方插件：@halo-dev/vite-plugin-halo-theme 1.0.3
- 官方插件仓库：halo-sigs/vite-plugin-halo-theme
- 固定 commit：9afd98119c2058a3e27b9162093b34cb5e9d24b7
- Adapter V2 CI：[run 53080129727](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53080129727)
- 最新验证 CI：[run 53080139961](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53080139961)
- 最新 Artifact：[joe-neo-parser-adapter-validation](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53080139961/artifacts/18377510779)

## 1. 本轮目标

依据项目源码基础选择与继承策略的阶段 3 顺序，将先前验证通过的 parser 修复整理为正式、可维护、可重复执行的独立适配方案。

本次工作只处理官方 Halo Vite 插件的 parser/generator 兼容层和最小 Vite fixture，不导入 Joe Next 正式源码、不改主题业务模板、不修改官方插件上游仓库，也不改变 Joe Next 的 Astro 构建配置。

## 2. 固定版本和来源校验

新增锁定文件：

- scripts/halo-vite-plugin-parser-adapter.lock.json

固定内容包括（适配器 V2）：

| 项目 | 固定值 |
|---|---|
| 仓库 | halo-sigs/vite-plugin-halo-theme |
| npm 包 | @halo-dev/vite-plugin-halo-theme |
| 版本 | 1.0.3 |
| Commit | 9afd98119c2058a3e27b9162093b34cb5e9d24b7 |
| parser.ts Git blob SHA-1 | c8093c9018f9a825523df61e41afa476b5cfcdbf |
| generator.ts Git blob SHA-1 | 4da2dea98b3cedd64aff02ed04ea37c4b2411e45 |

适配脚本在写入前校验插件包名、版本、Git commit 和两个源文件的 Git blob 指纹。任何一项不匹配都会失败退出，且不会写入 parser/generator 文件。

## 3. 适配器实现

新增文件：

- scripts/apply-halo-vite-plugin-parser-adapter.mjs

适配器具备以下行为：

1. 只允许作用于 lock 文件中固定的插件版本和 commit。
2. 只修改 src/template-compiler/parser.ts 和 src/template-compiler/generator.ts。
3. 通过唯一锚点和源文件指纹确认补丁位置，不依赖宽泛正则搜索后盲目替换。
4. 插入带版本标识的开始/结束标记；再次执行会校验补丁内容并保持文件不变。
5. 提供 --check 只读模式，可检查当前插件目录是否已经应用完全相同的适配。
6. 检测到标记缺失、重复、补丁体被修改或只应用了一半时，明确失败，不自动覆盖。
7. 两个文件均完成内存校验后才写入临时文件；若第二个文件提交失败，会恢复第一个文件原内容。
8. 不向 Joe Neo 根工程添加 patch-package、pnpm patchedDependencies 或官方插件运行依赖。

### 修复范围（Adapter V2）

| 修复 | 目的 |
|---|---|
| script/style raw-text 边界 | JavaScript/CSS 中的小于号和标签样式字符串不再被误解析 |
| title/textarea RCDATA 边界 | 标题和文本区域中的标签样式内容保持为文本 |
| iframe/xmp/noembed/noframes/noscript/plaintext | 保留这些 HTML 文本元素的内容边界 |
| HTML5 14 个 void elements | area、base、br、col、embed、hr、img、input、link、meta、param、source、track、wbr 不再进入 open-element stack |
| Thymeleaf 注释 <#-- ... --> | 保留 Halo/Thymeleaf 注释，不将其错误解析成普通标签 |
| XML processing instruction <? ... ?> | 保留 XML PI，不将其错误解析成元素 |
| EOF 未闭合元素 children | generator 不再丢弃未闭合元素已经解析的子节点 |

该适配器只针对固定版本的官方轻量 parser 行为；并未把它升级为完整 HTML5 parser，也不代表任意版本的官方插件都兼容。插件升级时必须重新核对源文件指纹、补丁锚点和测试结果。

## 4. 验证结果

### 4.1 适配器幂等性

CI 实际执行：

- 首次应用适配器。
- 运行 --check。
- 保存官方插件工作区 diff。
- 再次执行适配器。
- 再次运行 --check。
- 对比两次 diff。

两次 diff 完全一致；重复执行没有继续修改文件。最终插件工作区变更严格限定为：

- src/template-compiler/parser.ts
- src/template-compiler/generator.ts

### 4.2 错误版本拒绝测试

CI 将隔离副本的 package 版本改为 9.9.9 后执行适配器。脚本按预期拒绝该副本。

测试前后比较 parser/generator 的 SHA-256，两者均未变化，证明版本不匹配时不会修改源文件。

### 4.3 Parser 边界测试

新增：

- scripts/halo-vite-plugin-parser-adapter.test.mts

**15/15 PASS**

| 测试项 | 结果 |
|---|---|
| script raw text：小于号和类标签字符串 | PASS |
| script 内容中的其他结束标签 | PASS |
| 大写 script 标签和带空格的结束标签 | PASS |
| style raw text 和 CSS 类 HTML 内容 | PASS |
| 含 HTML/Thymeleaf 表达式的 Thymeleaf 注释 | PASS |
| EOF 未闭合 Thymeleaf 注释 | PASS |
| XML processing instruction | PASS |
| EOF 未闭合 XML PI | PASS |
| 多层未闭合元素 EOF children | PASS |
| 空 script/style 元素 | PASS |
| title/textarea RCDATA 内容 | PASS |
| iframe/xmp/noembed/noframes/noscript raw-text 内容 | PASS |
| 全部 14 个 HTML5 void elements 不捕获后续兄弟节点 | PASS |
| 普通 HTML 注释、doctype、属性和自闭合标签 | PASS |
| UTF-8 文本和 CRLF 换行 | PASS |

每项测试同时要求 parser → generator 输出与输入逐字节一致，并对关键 AST 节点类型作断言。

### 4.4 辅助模板集 round-trip

使用 Joe6 辅助参考源码固定 commit：

b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61

| 项目 | 结果 |
|---|---:|
| HTML 文件 | 60 |
| 字节级完全一致 | 60 |
| 不一致/解析错误 | 0 |

这 60 个文件包括 57 个 Halo 模板和 3 个 DPlayer HTML。Joe6 在此处仅作为辅助压力测试语料，不改变 Joe Next 为主要源码基础的决策。

报告和逐文件哈希由 scripts/verify-template-roundtrip.mts 生成。

### 4.5 官方插件构建与最小 Vite fixture

在固定官方插件 checkout 中执行：

- pnpm install --frozen-lockfile
- pnpm build（官方构建入口 vp pack）
- 最小 fixture 的 vp build

**5/5 PASS**

| 检查项 | 结果 |
|---|---|
| MPA：index.html、archives.html | PASS |
| Thymeleaf fragment 独立输出为 templates/fragments/header.html | PASS |
| th:replace 和 th:fragment 原样保留 | PASS |
| public/assets 文件字节级复制 | PASS |
| CSS/JS bundle 和 Halo 主题资源路径 | PASS |

最小构建输出实际包含：

- templates/index.html
- templates/archives.html
- templates/fragments/header.html
- templates/assets/*.css
- templates/assets/*.js

此项证明固定版本插件在受控最小 Vite fixture 中能够完成 MPA、fragment 和资源输出；它不是 Joe Next 完整主题生产构建。

## 5. CI 结论

CI run 53079350681 的 adapter-validation Job 为 success。完成的门禁包括：

- 固定插件版本、commit 和源码指纹校验。
- 适配器应用、只读校验和幂等性验证。
- 不支持版本负向测试和无修改保证。
- 15/15 parser V2 边界测试。
- 60/60 辅助模板 round-trip。
- 官方插件依赖安装和插件包构建。
- 最小 Vite MPA/fragment/public-assets/resource-path fixture 5/5。
- Joe Next 固定 commit 的 Astro 输出 20/20 parser round-trip 和两次 clean build 可重复性验证，见 [Joe Next 全量构建报告](./12-joe-next-astro-full-build-validation.md)。

## 6. 尚未通过或未覆盖的门禁

本轮不能据此宣称阶段 3 已全部完成。Joe Next 固定 commit 的完整 Astro 生产构建、20/20 模板 round-trip 和双次 clean build 内容哈希比较已通过；以下工作仍未在本分支完成：

1. Halo 2.28.1 实际安装、启用、主题设置读取/保存和页面渲染。
2. Halo 原生评论、搜索、交互、插件页面以及生产式 Thymeleaf 缓存回归。
3. 正式主题源码导入、旧构建链移除和阶段 4 功能开发。

**当前结论：parser adapter V2 固化、官方插件最小 Vite fixture、Joe Next 固定源码完整 Astro 生产构建、20/20 模板 round-trip 和两次 clean build 内容可重复性均已通过；Halo 2.28.1 运行时兼容性仍未验收。**

## 7. 下一项工作

依据项目阶段顺序，下一项进入**Halo 2.28.1 隔离实际运行验收**。使用临时数据库和临时管理员，安装当前固定 Joe Next 构建包，验证主题安装、启用、设置定义读取、核心页面与第三方插件的真实路由、运行时 fragment、资源请求和浏览器错误。不能把 CI 页面 smoke test 或最小 fixture 等同生产运行兼容性。

继续保持隔离分支；在完整构建和 Halo 实际运行验收通过前，不导入正式主题源码、不修改 main、不删除旧构建链。
