---
kind: upgrade-guide
description: "左侧栏不再提供“更多”按钮，注册到 sidebar.panellist.actions 的菜单行不再渲染。"
---

# 左侧栏不再提供“更多”菜单

[English](guide.md) | 中文

## 变更

在 v0.2.3-alpha.3 及之前，左侧栏在面板行下方画一个**更多**按钮，其菜单行来自 root 作用域的 `sidebar.panellist.actions` list。窄栏本身已通过固定行启动面板，因此该按钮与插槽一并移除；升级后，向该插槽注册行的插件不再渲染任何内容。`conversation.session.header.views.actions` 与 `sidebar.right.tab.guide.actions` 不受影响，`sidebar.panellist`、`sidebar.panel.icon` 和 `sidebar.panellist.trailing` 的行为保持现状，只是不再有取消固定入口。

`sidebar_menu_click` 的可选值同时收窄：`menu_name` 不再接受 `more`，`position` 不再接受 `sidebar_more`。

## 迁移

1. 从你的 Client 插件中删除所有 `ctx.slots.inject('sidebar.panellist.actions', …)` 调用，包括其 `register` 与文案贡献。
2. 把仍需保留的菜单行移到继续存在的 list：Conversation View 入口使用 `conversation.session.header.views.actions`，右侧栏引导卡片使用 `sidebar.right.tab.guide.actions`。两个 owner 都会传入 `entries`、`onOpen`、`onPinnedChange` 与 `onDismiss`；只服务左侧栏的行直接删掉。
3. 删除所有 `position: 'sidebar_more'` 或 `menu_name: 'more'` 埋点属性，以及该菜单内取消固定相关的界面。
4. 重新加载插件并打开左侧栏：不再出现“更多”按钮，保留的菜单行出现在你保留的菜单中，客户端日志不再报告未解析的插槽名。

[侧边栏 README](../../../../packages/client/ui-sidebar/README.zh.md) 列出该列仍声明的插槽，[`ui-entry-customization`](../../../../packages/client/ui-entry-customization/README.zh.md) 展示两个保留的注册位置。
