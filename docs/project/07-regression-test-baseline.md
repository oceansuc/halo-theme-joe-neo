# Joe Neo v1.0.0 回归测试基线（阶段 1）

> 本文件记录 Joe6 源码基线当前能提供的真实测试证据，以及 Joe Neo 后续必须建立的回归测试用例。没有实际执行的项目标记为 NOT RUN。

## 1. 测试环境与基线

| 项目 | 基线 |
|---|---|
| 源仓库 | oceansuc/oceansuc-halo-theme-joe6 |
| 源分支 | feature/remove-waline |
| Commit | `b4ea360f8ef5cfb6ff9bf70679d330dd198d6d61` |
| Halo 目标验收版本 | 2.28.1 |
| Node.js | GitHub Actions Node.js 22 |
| pnpm | 10.26.0 |
| Rolldown | 1.0.0-beta.58 |
| Halo Theme Package CLI | 1.0.0 |
| 自动化浏览器测试 | 未配置 |
| 单元测试 | 未配置 |

## 2. 已有自动化构建证据

### 成功运行

GitHub Actions：

[Run 52987282594](https://github.com/oceansuc/oceansuc-halo-theme-joe6/actions/runs/52987282594)

已确认以下步骤成功：

- Checkout
- Setup Node.js
- Setup pnpm
- Install dependencies
- Build and package
- Commit rebuilt minified JavaScript
- Verify Halo package
- Upload build artifact

构建输出：

- 包名：`theme-Joe6-1.6.6.zip`
- 日志报告体积：18.55 MB
- `unzip -t`：No errors detected in compressed data
- Artifact 上传成功

**结论：** 此证据证明该次提交在 GitHub Actions 环境中完成了构建、打包和 ZIP 完整性检查；不证明主题已在 Halo 2.28.1 安装或所有页面功能正常。

### 已确认的 CI 失败

以下运行在 “Commit rebuilt minified JavaScript” 步骤失败：

- [Run 52987275926](https://github.com/oceansuc/oceansuc-halo-theme-joe6/actions/runs/52987275926)
- [Run 52986879591](https://github.com/oceansuc/oceansuc-halo-theme-joe6/actions/runs/52986879591)
- [Run 52986851065](https://github.com/oceansuc/oceansuc-halo-theme-joe6/actions/runs/52986851065)

已读取 job logs，失败原因是：

`[rejected] HEAD -> feature/remove-waline (fetch first)`

即远端分支在该工作流尝试推送时已包含本地 checkout 不具备的提交，Git 拒绝非快进推送。构建和打包步骤本身均成功。是否由并发工作流、用户推送或其他提交导致，现有日志不能进一步确定。

## 3. 测试状态定义

- **PASS**：已有可复核的真实执行证据。
- **FAIL**：已有可复核的失败证据。
- **NOT RUN**：没有实际测试，不得推断通过。
- **STATIC REVIEW**：仅源码静态检查，不能替代运行测试。

## 4. 当前基线结果

| 编号 | 测试项目 | 当前状态 | 证据/备注 |
|---|---|---|---|
| B-01 | pnpm 依赖安装 | PASS | Actions run 52987282594 |
| B-02 | Rolldown 构建 | PASS | Actions run 52987282594 |
| B-03 | Halo 主题包生成 | PASS | Actions run 52987282594 |
| B-04 | ZIP 文件完整性 | PASS | unzip -t 无错误 |
| B-05 | CI 自动提交 min JS | FAIL（部分运行） | 3 次非快进推送失败 |
| B-06 | min CSS 与源 LESS 一致性 | NOT RUN | 无独立校验步骤 |
| B-07 | Halo 2.28.1 安装和启用 | NOT RUN | 无真实环境记录 |
| B-08 | 主题设置加载/保存 | NOT RUN | 无浏览器测试 |
| B-09 | 首页渲染 | NOT RUN | 无浏览器测试 |
| B-10 | 文章页渲染 | NOT RUN | 无浏览器测试 |
| B-11 | 分类/标签/归档页 | NOT RUN | 无浏览器测试 |
| B-12 | 友链/瞬间/相册/留言 | NOT RUN | 无浏览器测试 |
| B-13 | 搜索插件集成 | NOT RUN | 无浏览器测试 |
| B-14 | Halo 原生评论 | NOT RUN | 无真实提交记录 |
| B-15 | 评论跳转与评论解锁 | NOT RUN | 有代码，未实际回归 |
| B-16 | 代码复制/折叠/高亮 | NOT RUN | 无浏览器测试 |
| B-17 | 标签云和分类云 | NOT RUN | 无浏览器测试 |
| B-18 | Joe3 自定义文章元素 | STATIC REVIEW | 25 个元素注册；joe-pdf 注册代码注释 |
| B-19 | 桌面端响应式 | NOT RUN | 无截图/浏览器记录 |
| B-20 | 移动端响应式 | NOT RUN | 无真机记录 |
| B-21 | 暗色模式 | STATIC REVIEW | 设置和 CSS 存在；无视觉回归 |
| B-22 | 外部资源失败降级 | NOT RUN | 无网络故障测试 |
| B-23 | Lighthouse / Web Vitals | NOT RUN | 无性能基线 |
| B-24 | 安全/XSS/链接策略 | STATIC REVIEW | 已发现需要进一步验证的风险 |
| B-25 | 安装包在 Halo 中实际运行 | NOT RUN | ZIP 检查不等同安装验收 |

## 5. Joe Neo 必须建立的回归套件

### 模板/路由

- 首页、文章、独立页面。
- 标签/分类目录和详情。
- 归档、作者、友链、朋友圈、瞬间、相册、留言、404。
- 缺失数据、空数据和分页边界。

### 主题设置

- 23 个设置组按组抽测。
- 主题模式、资源 URL、导航、轮播、侧栏、文章、代码块、评论、相册和页脚重点覆盖。
- 关键设置默认值、保存值和前端生效值必须一致。

### 评论与内容

- Halo 原生评论显示、登录、匿名、提交、回复、跳转。
- 评论解锁：未评论、已评论、匿名、多个受限区块、API 失败和登录状态变化。
- Joe3 内容元素：至少覆盖标题、按钮、提示、云盘、音频、音乐、视频、Bilibili、PDF、Tabs、Timeline、折叠、复制、受限内容。

### 前端交互

- 搜索、移动菜单、回到顶部、暗色切换、文章目录。
- 代码复制、代码折叠、代码高亮。
- 3D 标签云和分类云失败回退。
- 相册懒加载、分页追加和筛选。
- 外部链接 target/rel。

### 性能与安全

- 首页、文章页、相册页分别测量 LCP、INP、CLS。
- 检查关键资源、第三方脚本、字体和图片加载。
- 检查 JS 错误、404、重复资源、长任务和不必要轮询。
- 测试外部服务不可用、慢网络和 reduced-motion。
- 检查富文本、动态 URL、HTML 注入和外部链接安全。

## 6. 验收约束

- 不得将源码存在某个函数当作功能通过。
- 不得将 ZIP 通过 unzip 当作 Halo 安装通过。
- 不得将开发者桌面浏览器测试当作移动端真机通过。
- 每个 PASS 必须关联测试日期、Halo 版本、浏览器/设备、测试步骤和证据。
- 每次模块修改只执行相关回归加必要的全局冒烟测试。
