/**
 * Root-owned frame measurement, panel preferences, and presentation reports.
 * The registration supplies a fresh store and binds its actions to ctx.layout.
 *
 * Only the dragged widths and the sidebar's open state are persisted
 * (preferences.ts); the rest of this state is a live measurement or a report
 * from the right panel's occupant.
 */
import { defineStore, type EngineStoreHandle, type EngineStoreInstance } from '@deepseek-ai/dsh-client-store'
import type { MainPanelId } from './service.ts'
import {
  clampWidth, RIGHTBAR_DEFAULT_RATIO, RIGHTBAR_MAX_RATIO, RIGHTBAR_MIN,
  SIDEBAR_AUTO_COLLAPSE, SIDEBAR_DEFAULT, SIDEBAR_DRAWER_BREAKPOINT, SIDEBAR_MAX, SIDEBAR_MIN, sidebarOpen,
} from './columns.ts'
import { readPanelWidths, readSidebarOpen, writePanelWidths, writeSidebarOpen } from './preferences.ts'

/**
 * Layout preferences. Only the sidebar and right panel widths survive a
 * reload; responsive concessions never rewrite widths, and the right panel's
 * expanded state belongs to its occupant.
 */
type LayoutState = {
  panelInfo: {
    /** Null selects the Conversation; global panels keep the current Session intact. */
    activePanelId: MainPanelId | null
  }
  layoutInfo: LayoutInfo
}

type LayoutInfo = {
  /**
   * Sidebar width preference in px, always inside the drag range whether the
   * sidebar is expanded or not; `sidebarClosed` carries the expansion state, so
   * collapsing the sidebar keeps the width the user dragged.
   */
  sidebar: number
  /** Whether the user collapsed the sidebar on a frame at or above the breakpoint. */
  sidebarClosed: boolean
  /** Last positive frame measurement; window width bootstraps the first render. */
  viewportWidth: number
  narrowExpanded: boolean
  /**
   * Saved right panel width in px, or null before its first opening. Resizing
   * the frame and closing the panel preserve this preference.
   */
  rightbar: number | null
  /**
   * Whether the right panel is drawn at all, in either presentation.
   *
   * Derived chrome, not a source of truth: whether the right surface is
   * expanded is a recorded fact owned by that surface, reported here so the
   * frame can place the panel's resize handle. The occupant reports it; nothing
   * else writes it.
   */
  rightbarShown: boolean
  /**
   * Whether the normal panel width reserves a grid track, including beneath
   * fullscreen. Reported by the occupant; always false while hidden.
   */
  rightbarTrack: boolean
  /** Reported fullscreen presentation; hides the outer resize handle. */
  rightbarFullscreen: boolean
  /**
   * Suppress transitions until another geometry action, after a fullscreen exit
   * or a report its occupant marked instant.
   */
  rightbarInstant: boolean
}

/**
 * Annotation twin of the actions literal below (the export needs a declared
 * return type); drift fails assignability at the defineStore call.
 */
type LayoutActions = {
  selectPanel: (draft: LayoutState, panelId: MainPanelId | null) => void
  retainMainPanels: (draft: LayoutState, panelIds: readonly string[]) => void
  setSidebar: (draft: LayoutState, px: number) => void
  toggleSidebar: (draft: LayoutState) => void
  setViewportWidth: (draft: LayoutState, width: number) => void
  setRightbar: (draft: LayoutState, px: number) => void
  openRightbar: (draft: LayoutState, track: boolean, fullscreen: boolean, instant?: boolean) => void
  closeRightbar: (draft: LayoutState, instant?: boolean) => void
}

/**
 * Create the layout panel store handle. The sidebar keeps its dragged px width
 * across a collapse, symmetrically with the right panel, so reopening restores
 * the user's width rather than the contract default. The right panel
 * initializes at 45% of the frame on first opening and keeps that px preference
 * across resizes and close. Drag writes clamp to the current frame's range.
 * Narrow sidebar toggles change only the expansion override; opening the right
 * panel clears that override.
 * @returns the store handle (spec + type + identity + factory in one).
 */
export function createLayoutStore(): EngineStoreHandle<LayoutState, LayoutActions> {
  const handle = defineStore({
    init: (): LayoutState => {
      // The window's inner width is the first frame measurement, so the stored
      // right-panel width is clamped against the frame it will actually open in.
      const viewportWidth = window.innerWidth
      const stored = readPanelWidths(viewportWidth)
      // Without a stored choice the width decides: expanded wide, collapsed narrow.
      const chosenOpen = readSidebarOpen()
      return {
        panelInfo: { activePanelId: null },
        layoutInfo: {
          sidebar: stored?.sidebar ?? SIDEBAR_DEFAULT,
          sidebarClosed: chosenOpen !== null && !chosenOpen,
          viewportWidth,
          narrowExpanded: chosenOpen ?? false,
          rightbar: stored?.rightbar ?? null,
          rightbarShown: false,
          rightbarTrack: false,
          rightbarFullscreen: false,
          rightbarInstant: false,
        },
      }
    },
    actions: {
      selectPanel: (d, panelId: MainPanelId | null) => {
        d.panelInfo.activePanelId = panelId
        if (d.layoutInfo.viewportWidth < SIDEBAR_DRAWER_BREAKPOINT) d.layoutInfo.narrowExpanded = false
      },
      retainMainPanels: (d, panelIds: readonly string[]) => {
        if (d.panelInfo.activePanelId !== null && !panelIds.includes(d.panelInfo.activePanelId)) {
          d.panelInfo.activePanelId = null
        }
      },
      setSidebar: (d, px: number) => {
        d.layoutInfo.rightbarInstant = false
        d.layoutInfo.sidebar = clampWidth(px, SIDEBAR_MIN, SIDEBAR_MAX)
      },
      // Narrow toggles flip only the override: the width preference survives
      // untouched, so re-widening restores the pre-squeeze layout. Wide toggles
      // flip `sidebarClosed`, which likewise leaves the dragged width in place.
      toggleSidebar: (d) => {
        d.layoutInfo.rightbarInstant = false
        if (d.layoutInfo.viewportWidth < SIDEBAR_AUTO_COLLAPSE) d.layoutInfo.narrowExpanded = !d.layoutInfo.narrowExpanded
        else d.layoutInfo.sidebarClosed = !d.layoutInfo.sidebarClosed
      },
      // Crossing the breakpoint in either direction drops the override: the
      // narrow default is auto-collapsed, the wide state is the preference.
      setViewportWidth: (d, width: number) => {
        if (d.layoutInfo.viewportWidth === width) return
        d.layoutInfo.rightbarInstant = false
        if ((d.layoutInfo.viewportWidth < SIDEBAR_AUTO_COLLAPSE) !== (width < SIDEBAR_AUTO_COLLAPSE)
          || (d.layoutInfo.viewportWidth < SIDEBAR_DRAWER_BREAKPOINT) !== (width < SIDEBAR_DRAWER_BREAKPOINT)) {
          d.layoutInfo.narrowExpanded = false
        }
        d.layoutInfo.viewportWidth = width
      },
      setRightbar: (d, px: number) => {
        d.layoutInfo.rightbarInstant = false
        d.layoutInfo.rightbar = clampWidth(px, RIGHTBAR_MIN, Math.max(RIGHTBAR_MIN, d.layoutInfo.viewportWidth * RIGHTBAR_MAX_RATIO))
      },
      openRightbar: (d, track: boolean, fullscreen: boolean, instant?: boolean) => {
        if (instant === true) d.layoutInfo.rightbarInstant = true
        else if (!d.layoutInfo.rightbarShown || d.layoutInfo.rightbarTrack !== track || d.layoutInfo.rightbarFullscreen !== fullscreen) {
          d.layoutInfo.rightbarInstant = d.layoutInfo.rightbarFullscreen && !fullscreen
        }
        if (!d.layoutInfo.rightbarShown && d.layoutInfo.viewportWidth < SIDEBAR_AUTO_COLLAPSE) d.layoutInfo.narrowExpanded = false
        d.layoutInfo.rightbar ??= Math.max(RIGHTBAR_MIN, Math.round(d.layoutInfo.viewportWidth * RIGHTBAR_DEFAULT_RATIO))
        d.layoutInfo.rightbarShown = true
        d.layoutInfo.rightbarTrack = track
        d.layoutInfo.rightbarFullscreen = fullscreen
      },
      closeRightbar: (d, instant?: boolean) => {
        if (instant === true) d.layoutInfo.rightbarInstant = true
        else if (d.layoutInfo.rightbarShown) d.layoutInfo.rightbarInstant = d.layoutInfo.rightbarFullscreen
        d.layoutInfo.rightbarShown = false
        d.layoutInfo.rightbarTrack = false
        d.layoutInfo.rightbarFullscreen = false
      },
    },
  })
  // Persistence attaches per instance, after the store's own init has read the
  // stored preferences back. Writes are debounced by value comparison rather than
  // by time: a window resize repaints the frame's measurement on every frame, and
  // none of those updates may touch storage. The sidebar's open state is stored
  // only for a manual toggle — a resize and an opening right panel move the same
  // two facts through the responsive rules, so a width change or a right-panel
  // transition in the same update suppresses that write.
  const persistPreferences = (instance: EngineStoreInstance<LayoutState, LayoutActions>): void => {
    const initial = instance.getSnapshot().layoutInfo
    let last = {
      sidebar: initial.sidebar,
      rightbar: initial.rightbar,
      viewportWidth: initial.viewportWidth,
      sidebarClosed: initial.sidebarClosed,
      narrowExpanded: initial.narrowExpanded,
      rightbarShown: initial.rightbarShown,
    }
    instance.subscribe(() => {
      const next = instance.getSnapshot().layoutInfo
      if (next.sidebar !== last.sidebar || next.rightbar !== last.rightbar) {
        writePanelWidths({ sidebar: next.sidebar, rightbar: next.rightbar })
      }
      const toggled = next.viewportWidth === last.viewportWidth
        && next.rightbarShown === last.rightbarShown
        && (next.sidebarClosed !== last.sidebarClosed || next.narrowExpanded !== last.narrowExpanded)
      if (toggled) writeSidebarOpen(sidebarOpen(next))
      last = {
        sidebar: next.sidebar,
        rightbar: next.rightbar,
        viewportWidth: next.viewportWidth,
        sidebarClosed: next.sidebarClosed,
        narrowExpanded: next.narrowExpanded,
        rightbarShown: next.rightbarShown,
      }
    })
  }
  return {
    ...handle,
    create(scopeKey?: string) {
      const instance = handle.create(scopeKey)
      persistPreferences(instance)
      return instance
    },
  }
}
