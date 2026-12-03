---
kind: upgrade-guide
description: "The left sidebar drops its More button, so registrations into sidebar.panellist.actions stop rendering."
---

# The left sidebar no longer hosts a More menu

English | [中文](guide.zh.md)

## Change

Through v0.2.3-alpha.3, the left sidebar drew a **More** button under its panel rows and filled it from the root-scoped `sidebar.panellist.actions` list. The rail already launches panels through its pinned rows, so the button and that slot are gone; a plugin that registered rows there renders nothing after upgrading. `conversation.session.header.views.actions` and `sidebar.right.tab.guide.actions` are unchanged, and `sidebar.panellist`, `sidebar.panel.icon`, and `sidebar.panellist.trailing` keep their current behavior minus the unpin affordance.

`sidebar_menu_click` also narrows: `menu_name` no longer accepts `more`, and `position` no longer accepts `sidebar_more`.

## Migration

1. Remove every `ctx.slots.inject('sidebar.panellist.actions', …)` call from your client plugin, including its `register` and locale contributions.
2. Move the rows that must stay reachable onto a surviving list: `conversation.session.header.views.actions` for Conversation View entries, or `sidebar.right.tab.guide.actions` for right-sidebar guide cards. Both owners pass `entries`, `onOpen`, `onPinnedChange`, and `onDismiss`; drop the rows that only served the sidebar.
3. Delete any `position: 'sidebar_more'` or `menu_name: 'more'` analytics attribute, and any UI that named an unpin action inside that menu.
4. Reload the plugin and open the left sidebar: the More button is absent, your remaining rows appear in the menus you kept, and the client log reports no unresolved slot name.

The [sidebar README](../../../../packages/client/ui-sidebar/README.md) lists the slots the column still declares, and [`ui-entry-customization`](../../../../packages/client/ui-entry-customization/README.md) shows both surviving registrations.
