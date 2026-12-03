/** Folded Conversation Views, plugin discovery while reachable, and creation. */
import { useCallback } from 'react'
import {
  IconCheckOutlineRegular, IconPluginPinwheelOutlineRegular, IconPlusOutlineRegular, MenuItemButton,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import css from './EntryMenu.module.css'

/** Navigation region whose More menu hosts one registration. */
export type EntryRegion = 'conversation' | 'rightbar'

/** Region identity and footer actions injected into each registration. */
export interface EntryMenuInjected {
  /** Region of this registration; selects analytics attributes and the Creator prompt. */
  readonly region: EntryRegion
  readonly hooks: {
    /** Whether the Plugins page navigation service is present; the discovery row shows only while it is. */
    readonly pluginNavigation: HostObservable<boolean>
  }
  /** Open the Plugins main list. */
  readonly browsePlugins: () => void
  /** Start a Creator draft with this region's prompt without sending it. */
  readonly createPlugin: () => void
}

// Both region owners declare the same fields; the Conversation slot names them.
type EntryMenuContentProps = PropsRuntime<'conversation.session.header.views.actions'>
  & PropsLocale<'entryCustomization'> & InjectFace<EntryMenuInjected>

/** One entry the region's More menu lists. */
type EntryMenuEntry = EntryMenuContentProps['entries'][number]

/**
 * Render one listed entry with its open action bound to that entry.
 * @param props - the entry and the region's dismissal and open callbacks.
 * @returns the entry row.
 */
function EntryMenuRow({ entry, onDismiss, onOpen }: {
  readonly entry: EntryMenuEntry
  readonly onDismiss: EntryMenuContentProps['onDismiss']
  readonly onOpen: EntryMenuContentProps['onOpen']
}) {
  const open = useCallback((): void => { onDismiss(); onOpen(entry.id) }, [entry.id, onDismiss, onOpen])
  return <MenuItemButton current={entry.active === true} onSelect={open}>
    <span className={css.entryName}>
      <span className={css.entryTitle}>{entry.label}</span>
      {entry.active === true && <IconCheckOutlineRegular size={16} className={css.activeMark} />}
    </span>
  </MenuItemButton>
}

/**
 * Render folded Conversation Views, followed by discovery and Creator actions.
 * @param props - Owner dismissal callback, injected actions, and localized copy.
 * @returns Menu rows for the region's More menu.
 */
export function EntryMenuContent({
  entries, onOpen, region, onDismiss, usePluginNavigation, browsePlugins, createPlugin, t,
}: EntryMenuContentProps) {
  const moreEntries = region === 'conversation' ? entries : []
  const browsable = usePluginNavigation(present => present)
  const install = useCallback((): void => { onDismiss(); browsePlugins() }, [browsePlugins, onDismiss])
  const create = useCallback((): void => { onDismiss(); createPlugin() }, [createPlugin, onDismiss])
  return <>
    {moreEntries.map(entry => <EntryMenuRow key={entry.id} entry={entry} onDismiss={onDismiss} onOpen={onOpen} />)}
    {browsable && <MenuItemButton separatorBefore={moreEntries.length > 0} icon={<IconPluginPinwheelOutlineRegular size={16} />}
      onSelect={install}>
      {t('install')}
    </MenuItemButton>}
    <MenuItemButton icon={<IconPlusOutlineRegular size={16} />} separatorBefore={!browsable && moreEntries.length > 0}
      onSelect={create}>
      {t('create')}
    </MenuItemButton>
  </>
}
