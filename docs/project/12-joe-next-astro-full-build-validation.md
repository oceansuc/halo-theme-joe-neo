# Joe Neo 阶段 3：Joe Next 全量 Astro 生产构建与可重复构建验证

- 日期：2027-01-01
- 隔离分支：phase-3/parser-adapter-hardening
- Joe Next 仓库：acanyo/theme-joe-next
- 固定 commit：5bf5f47084e261b5de438d124fb7f7a82641dddd
- Node.js：22.23.4
- pnpm：10.26.0
- Astro：7.4.2
- 官方 Halo Vite parser：v1.0.3，独立应用 Joe Neo adapter V2
- CI：[run 53080326306](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53080326306)
- Artifact：[joe-next-full-production-build](https://github.com/oceansuc/halo-theme-joe-neo/actions/runs/53080326306/artifacts/18378465025)

## 1. 本轮目标和边界

以 Joe Next 固定源码 commit 为主基线，执行干净环境的完整生产构建、全部页面和资源输出验证、独立 parser round-trip，以及第二次干净构建的可重复性比对。

本轮没有将 Joe Next 源码复制进 Joe Neo 仓库，也没有把官方 Halo Vite 插件的 config hook 注入 Astro。官方 parser adapter 仅作为独立模板保真测试工具使用。

没有修改 Joe Next 上游仓库，没有修改 Joe Neo main，没有导入正式主题源码，没有删除旧构建链，也没有把 Joe Next 构建包当成 Joe Neo 发布包。

## 2. 固定构建基线

| 项目 | 固定值 |
|---|---|
| 仓库 | acanyo/theme-joe-next |
| Commit | 5bf5f47084e261b5de438d124fb7f7a82641dddd |
| Node.js | 22.23.4 |
| pnpm | 10.26.0 |
| Astro | 7.4.2 |
| 官方 Halo Vite parser | @halo-dev/vite-plugin-halo-theme 1.0.3 |
| parser adapter | Joe Neo V2 |

Joe Next 原生构建链为 Astro + 其现有 Astro integrations，最终输出 Halo templates 和静态资源。此次没有使用官方 Halo Vite 插件替代 Astro 构建入口。

## 3. 实际 CI 命令

以下命令在固定源码 checkout 的干净 runner 中完成：

1. pnpm install --frozen-lockfile
2. pnpm check
3. pnpm test
4. pnpm build
5. pnpm qa:size
6. 对生成 templates 做独立 parser byte-roundtrip
7. 删除 templates 和 dist 后，再次执行 pnpm build 和 pnpm qa:size
8. 对两轮 templates 与 theme ZIP 解包目录生成 SHA-256 清单并比较

CI 的 full-production-build Job 最终为 success。

## 4. 完整构建输出检查

| 检查项 | 结果 |
|---|---:|
| Astro 页面入口 | 20 |
| 对应 HTML 模板输出 | 20/20 |
| 缺失页面 | 0 |
| layout.html Thymeleaf fragment 声明保留 | PASS |
| layout.html Thymeleaf fragment replacement 保留 | PASS |
| public 源文件 | 118 |
| public 文件字节级原样复制 | 118/118 |
| public 缺失或变更 | 0 |
| 构建生成资源 | 189 |
| JavaScript | 60 |
| CSS | 18 |
| 未解析的 Halo 主题资源 URL | 0 |

模板输出包括首页、文章、分类、标签、作者、装备、友链、瞬间、图库、关于、留言、404 和 layout.html 等 20 个页面入口。

Astro 输出路径基于：

/themes/theme-joe-next

构建完整性脚本验证所有对应本地资源引用均能在 templates 输出目录找到。

## 5. Parser V2 对 Joe Next 生成模板的独立验证

第一轮完整构建显示 parser V1 对 Joe Next 输出的 20 个 HTML 模板均存在差异。对官方轻量 parser 源码审查后确认，它将没有显式 / 的 HTML5 void 元素当作普通开放元素压入 stack，导致后续 DOM 节点被错误嵌套。

因此 adapter 升级为 V2，增加：
- HTML5 14 个 void elements：area、base、br、col、embed、hr、img、input、link、meta、param、source、track、wbr。
- RCDATA：title、textarea。
- legacy raw-text：iframe、xmp、noembed、noframes、noscript；并保留 script/style 和 plaintext 边界。

V2 新增相应边界测试，完整 adapter CI 为 15/15；Joe6 辅助语料仍保持 60/60。

在 Joe Next 固定 commit 的 Astro 构建输出上重新运行独立 parser round-trip：

| 项目 | 结果 |
|---|---:|
| 测试模板 | 20 |
| 字节级完全一致 | 20 |
| 不一致 | 0 |

这表明固定版本 parser adapter V2 对本次 Joe Next 20 个生成模板通过无损保真检查。它不等于官方 Vite 插件已被接入 Astro 构建链。

## 6. 两次干净构建的可重复性

CI 在同一个固定 commit 和依赖 lockfile 下，分别执行两次 clean build。每次构建前都清除 templates 和 dist。

构建后分别对：
- templates 全部文件；
- theme ZIP 解包后的全部文件；

生成 SHA-256 清单。安装包清单以相对于解包根目录的路径记录，避免不同临时解压目录名影响比较。

两次清单逐行比较通过：
- templates 文件内容和相对路径一致。
- theme ZIP 内部所有文件内容和相对路径一致。

因此本次固定环境下的模板与安装包内容可重复构建门禁通过。ZIP 容器本身的时间戳/压缩元数据是否逐字节一致没有作为本项判定条件；本项比较的是解包后的文件内容及相对路径。

## 7. 安装包和体积预算

- 生成安装包：theme-joe-next-1.0.5.zip
- ZIP 大小：4,139,976 bytes（约 3.95 MB）
- theme-package 完成。
- pnpm qa:size 全部通过。

构建过程中 Vite 对 vconsole.min.js 的直接 eval 给出安全/压缩警告。构建没有因此失败；该依赖告警保留给后续第三方依赖安全审计，本轮未擅自修改上游依赖。

## 8. 阶段结论

**Joe Next 固定源码 commit 的检查、测试、完整 Astro 生产构建、20/20 页面模板输出、118/118 public 字节级复制、资源路径、主题打包、体积预算、20/20 parser round-trip 和两次 clean build 内容哈希比对全部通过。**

本结论仅适用于固定的 Joe Next 上游源码基线和本轮隔离 CI。它不代表：
- Joe Neo 正式主题源码已经导入。
- Joe Neo 自身已经完成打包。
- Halo 2.28.1 已安装、启用此包或完成真实页面渲染。
- 第三方插件实际数据和运行时 fragment 已通过。
- 主题设置保存、评论、搜索、点赞、收藏等交互已通过。
- 上游依赖的所有安全告警已经处理。

## 9. 下一项

依照项目阶段顺序，下一项进入隔离 Halo 2.28.1 实际运行验收：安装并启用当前构建包，检查核心路由、主题设置读取/保存、第三方插件页面与 layout.html runtime fragment、静态资源和浏览器运行时错误。

测试只使用临时数据库和临时管理员，不连接用户生产站点。运行验收未通过之前，不导入正式 Joe Next 源码、不修改 main、不移除旧构建链。
