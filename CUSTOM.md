# CUSTOM.md

本文件记录 `my-dsh` 分支相对于上游 `origin/master` 的个性化改动，供后续同步上游时快速识别需要保留的行为、冲突处理方向和验证范围。

- 分支：`my-dsh`
- 当前基线：`origin/master` `0.3.0-rc.4`（26 个个性化提交线性 rebase 到上游之上，无额外同步 merge commit）
- 冲突处理原则：保留本地个性行为，同时接受上游新增的能力与修复；不要整文件回退上游改动。

## 1. 布局与窗口状态持久化

### 侧边栏开合状态

- 新增本地持久化记录 `dsh.layout.sidebar.v1`，保存用户手动切换的侧边栏开合状态。
- 只有手动开关会写入持久化状态；由窗口宽度、右侧面板或响应式规则引起的自动变化不写入用户选择。
- 响应式展开判断统一收敛到 `sidebarOpen()`，供 store 初始化、持久化过滤和 `AppFrame` 共用。
- 合并上游时注意保留上游“没有插件占据 sidebar slot 时不预留列”的守卫。

主要文件：

- `packages/client/ui-layout/src/client/preferences.ts`
- `packages/client/ui-layout/src/client/stores.ts`
- `packages/client/ui-layout/src/client/columns.ts`
- `packages/client/ui-layout/src/client/AppFrame.tsx`
- `packages/client/ui-layout/src/client/service.ts`

### 侧边栏宽度与折叠状态分离

- `sidebar` 始终保存有效宽度，新增 `sidebarClosed` 表示折叠状态，`toggleSidebar` 只切换 `sidebarClosed`。
- 修复折叠时把宽度写成 `0`，导致重新展开总是回到默认宽度、刷新后也无法恢复宽度的问题。
- 从存储恢复宽度时按当前窗口范围重新 clamp，而不是把宽度 `0` 解释为关闭。

### 拖拽宽度持久化

- 侧边栏和右侧面板的拖拽宽度写入独立 localStorage 记录，不使用 store 自带的全量 `persist`（避免把视口测量值、活动主面板和右侧面板展示状态一起写入）。
- 宽度变化时才写入存储，窗口 resize 产生的逐帧重绘不会触发写入。
- 恢复时按当前窗口尺寸重新限制宽度。

### 桌面端窗口位置和尺寸

- 窗口边界保存到 `userData/window-bounds.json`，在 move、resize、maximize 事件上通过合并定时器写入，关闭前再 flush 一次。
- 同步读取窗口边界，避免异步读取导致窗口先以默认尺寸显示再跳动。
- 保存的位置不在任何已连接显示器上时丢弃；最大化会话以默认尺寸重新以最大化打开。

主要文件：

- `apps/desktop/src/main.ts`
- `apps/desktop/src/window-bounds.ts`
- `apps/desktop/tests/window-bounds.spec.ts`
- `packages/client/ui-layout/tests/layout-store.client.spec.ts`

## 2. 左侧栏“更多”菜单退役

- 移除左侧栏面板行下方的 **More** 按钮、`PanelMoreMenu` 以及 `sidebar.panellist.actions` 插槽。
- 移除侧边栏的 `panel-pins.ts` 本地未固定集合和相关 pin 回调。
- `ui-entry-customization` 仅保留两个区域：会话视图（Conversation View）和右侧栏引导菜单。
- `product-analytics` 移除 `sidebar_more` 位置及 `SidebarAnalyticsEntry` / `SidebarAnalyticsPosition` 中仅对应 More 按钮的成员。
- 保留上游的函数型 prop `useCallback` 包装规则。
- 插槽文档与升级指南记录此破坏性变化；升级指南当前位于 `docs/upgrade-guide/v0.2.3-alpha.3/sidebar-panellist-actions-retired/`，后续上游版本变化时随版本目录迁移。

主要文件：

- `packages/client/ui-sidebar/src/client/SidebarRoot.tsx`
- `packages/client/ui-sidebar/src/client/contract/slots.ts`
- `packages/client/ui-sidebar/src/client/index.ts`
- `packages/client/ui-sidebar/src/client/locales.ts`
- `packages/client/ui-entry-customization/src/client/EntryMenuContent.tsx`
- `packages/client/ui-entry-customization/src/client/index.ts`
- `packages/client/product-analytics/src/events.ts`
- `packages/extensions/cordis-client-runner/src/client/slot-catalog.ts`
- `docs/subsystems/slots.md`
- `docs/upgrade-guide/v0.2.3-alpha.3/sidebar-panellist-actions-retired/`

## 3. 运行状态六格矩阵

- 新增共享组件 `RunningMatrix`（六格运行矩阵），替换聊天中的动画鲸鱼和工作区会话行的旋转圆点 `StateDot`。
- 运行提示文案从 “Deep diving for” 改为 “Running for”。
- 删除 `RunningWhaleTail.tsx`、`running-whale@2x.png` 以及鲸鱼遮罩/内联样式相关代码。
- 合并上游时保留六格矩阵的 e2e 文本选择断言，以及 `ui-primitives` README 中的 `RunningMatrix` 行。

主要文件：

- `packages/client/ui-primitives/src/client/RunningMatrix.tsx`
- `packages/client/ui-primitives/src/client/RunningMatrix.module.css`
- `packages/client/ui-chat/src/client/chat/RunningStatus.tsx`
- `packages/client/ui-chat/src/client/chat/ChatView.module.css`
- `packages/client/ui-workspace/src/client/rows/Rows.tsx`
- `packages/client/ui-workspace/src/client/rows/Rows.module.css`
- `apps/web/tests/reasoning-preview.e2e.ts`

## 4. 图标与视觉样式

### 线稿图标

- 文件夹开启/关闭图标共用同一圆角轮廓，仅折痕不同（关闭为直线，打开为折线），Regular/Medium 均使用该路径。
- 面板、插件、日程、侧边栏开关等图标统一为 1px 描边、圆角连接的线稿风格。
- 会话面板开关使用时间线列表图标；相关同族图标统一为 16px 视觉尺寸。
- 工作区行悬停时不再把文件夹切换为三角形，移除 chevron 插槽与旋转动画。
- 悬停填充限定在 `@media (hover: hover)`，避免触屏设备点击后样式卡住。

### 主题与布局细节

- 四个滚动条 token 使用 `color-mix(... 70%, transparent)`，滑块透明度 30%；更新滚动条 e2e 与几何快照中的 `color(srgb ... / 0.7)` 形式。
- `border-l4` 透明度减半：浅色 `0.16 -> 0.08`，深色 `0.2 -> 0.1`。
- 强调色 `#143068d1` 改写为 `rgb(40 49 66 / 92%)`。
- 右侧面板全屏模式下移除停靠面板左侧多余的细线；push 展示保持原样。
- 会话标题悬停时不再跑马灯滚动，保持单行省略；完整标题通过 hover card 查看，移除 marquee 效果和相关 fade-mask 样式。
- 关闭输入框和桌面窗口的拼写检查（`spellcheck=false`），浏览器构建与桌面壳保持一致。

主要文件：

- `packages/client/ui-primitives/src/client/icons/artwork.ts`
- `packages/client/ui-primitives/src/client/icons/shared-artwork.tsx`
- `packages/client/ui-primitives/src/client/icons/index.tsx`
- `packages/client/ui-session-panel/src/client/SessionPanelToggle.tsx`
- `packages/client/ui-workspace/src/client/rows/Rows.tsx`
- `packages/client/ui-workspace/src/client/rows/Rows.module.css`
- `packages/client/ui-theme/src/styles/design-platform.css`
- `packages/client/ui-sidebar-right/src/client/shell/SidebarRight.module.css`
- `packages/client/ui-conversation/src/client/input/editor/ComposerContentEditable.tsx`
- `apps/desktop/src/main.ts`
- `snapshots/web/sidebar-scrollbar/geometry.expected.md`

## 5. 聊天轮次操作页脚

- 修复以工具结果收尾且没有 assistant 文本的 completed 轮次不渲染 `MessageIconActions` 的问题。
- `turn-tail` 投影新增 footer 回退：`closing` 缺失且轮次以 completed 结束时，使用最后一个定稿 Assistant 作为 footer。
- 视图根据 footer 决定是否显示操作行；文本为空时隐藏复制按钮，保留分支和用量操作。
- 最新且 completed 的轮次常显操作行，其余结尾和历史轮次仍为悬停显示。

主要文件：

- `packages/client/ui-chat/src/client/conversation-nodes/turn-tail.ts`
- `packages/client/ui-chat/src/client/contract/chat-nodes.ts`
- `packages/client/ui-chat/src/client/chat/TurnTailNodeView.tsx`
- `packages/client/ui-chat/src/client/chat/MessageIconActions.tsx`

## 6. 后端与工具链修复

### MCP Streamable HTTP 会话释放

- 客户端放弃或断开 Streamable HTTP 会话时释放服务端会话，避免遗留孤立会话。
- 覆盖连接、generation 和 transport 层；新增 stateful HTTP fixture 和 `http-session.spec.ts`。
- 合并上游时保留 `packages/mcp/mcp-client/tests/stateful-http-fixture.ts` 及会话释放测试。

主要文件：

- `packages/mcp/mcp-client/src/connection.ts`
- `packages/mcp/mcp-client/src/generation.ts`
- `packages/mcp/mcp-client/src/transport.ts`
- `packages/mcp/mcp-client/tests/http-session.spec.ts`
- `packages/mcp/mcp-client/tests/stateful-http-fixture.ts`

### Typert 生成器识别已安装包声明

- 声明归属识别从“仅生成器自身注册集合”扩展为回退查找最近的 `node_modules` 包清单。
- 生成范围仍只覆盖当前 face aggregate 引用的工作区注册。
- 使仓库外包可以发布 Remote artifacts，不再报 “publishes Remote artifacts but has no Remote methods”。

主要文件：

- `packages/typert/generator/src/analyzer.ts`
- `packages/typert/generator/tests/remote-model.spec.ts`

### Web 构建兼容

- `apps/web/product-isolation.ts` 在构建上下文没有 `getWatchFiles` 时探测方法并回退为空列表，避免 Rolldown 的 `generateBundle` 阶段抛错。

## 7. 构建与工程配置

- 新增桌面端本地打包启动器 `apps/desktop/scripts/package-local.mjs`，汇总官方打包阶段，提供 `all`、`prepare`、`pack` 三种模式；`apps/desktop/package-local.cmd` 为 Windows 双击入口。
- 把桌面本地打包脚本登记为构建专用可执行源（`scripts/verify-application-entrypoints.ts`）。
- 固定 `micromark-util-types` 到 `2.0.3`，避免两份版本导致客户端类型面 Markdown 扩展解析失败。
- `.gitignore` 忽略 `.commandcode`。

主要文件：

- `apps/desktop/scripts/package-local.mjs`
- `apps/desktop/package-local.cmd`
- `scripts/verify-application-entrypoints.ts`
- `pnpm-workspace.yaml`
- `pnpm-lock.yaml`
- `.gitignore`

## 本次同步适配要点（`0.3.0-rc.4`）

- 上游已新增自己的 `dsh.layout.widths` 面板宽度持久化与 `saveLayoutWidths`；rebase 时已替换为本分支的 `dsh.layout.widths.v1` / `preferences.ts` 方案，移除旧导出并更新 `ui-layout` 的 `index.ts` 与测试。
- 上游 `AppFrame` 新增 `sidebarOccupied` 守卫，已与本地 `sidebarOpen(layoutInfo)` 合并，保持“无插件占据 sidebar slot 时不预留列”。
- `ui-dockkit/TabPanel.tsx` 同时保留本地 `ICON_REGULAR_STROKE` 线稿描边与上游 `TabRecord` 类型。
- 上游重构了 `chat-snapshot-fixture.client.ts` 的 `legacy` 结构；本地的 turn-tail footer 回退逻辑已改为使用上游 `messages` / `ChatFixtureInput`。
- `mcp-client/http-session.spec.ts` 的挂载夹具补充上游新要求的 `PersistedSessionDataService`。
- `apps/desktop` 的 `FakeWindow` 测试夹具与上游重复的 `maximize` / `isMaximized` 声明已去重。
- `ui-layout` 的 README 段落、i18n 记录与测试已按合并后的行为重新记录。

## 上游同步检查清单

1. **保留本地状态字段与存储键**：`dsh.layout.sidebar.v1`、`sidebarClosed`、侧边栏/右侧栏宽度记录、`window-bounds.json`。
2. **保留布局守卫合并**：本地持久化逻辑与上游“无插件占位时不预留列”等响应式规则同时存在。
3. **保留左侧栏精简结果**：不要恢复 `PanelMoreMenu`、`sidebar.panellist.actions`、`sidebar_more`，或给入口定制重新加回 sidebar 区域。
4. **保留六格矩阵**：不要恢复 `RunningWhaleTail`、鲸鱼图片及鲸鱼运行文案。
5. **保留图标与样式覆盖**：文件夹线稿、16px 图标、滚动条 70% 不透明度、`border-l4` 减半透明度、全屏无左侧细线、标题悬停不滚动。
6. **保留聊天 footer 回退**：工具结果收尾的无文本 completed 轮次仍需显示操作页脚。
7. **保留 MCP 会话释放与 Typert 安装包识别**：同步对应测试 fixture。
8. **保留桌面打包与拼写检查改动**：本地打包脚本需保持在入口点白名单内。
9. **文档与快照**：冲突解决后同步更新双语 README/i18n 记录、升级指南版本目录和滚动条几何快照。
10. **验证命令**：按改动面执行 `pnpm run typecheck`、`pnpm run lint`、相关 unit/client spec、`pnpm run test:docs` 或 `pnpm run doc-sync`；涉及构建产物时执行 `pnpm run build`。
