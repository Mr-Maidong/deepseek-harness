/** Right sidebar slide and reveal-flash style contracts. */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('../src/client/shell/SidebarRight.module.css', import.meta.url)), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
const host = String.raw`:global\(\[data-dockkit-host='dock'\]\)`

describe('SidebarRight.module.css', () => {
  it('keeps panel width local except for closed docks and items joining an animated opening', () => {
    const distance = String.raw`--dsh-sidebar-width:\s*var\(--dsh-sidebar-right-panel-width\);`
    expect(css).toMatch(/@property --dsh-sidebar-right-panel-width\s*\{\s*syntax: '<length>';\s*inherits: false;\s*initial-value: 0px;/)
    expect(css).toMatch(/\.panel\s*\{[^{}]*\bwidth: var\(--dsh-sidebar-right-panel-width\);/)
    expect(css).toMatch(new RegExp(String.raw`\.panel:not\(\[data-sidebar-right-open\]\)\s*\{\s*${distance}\s*}`))
    // Reduced motion need not produce a transitionend to clear the opening marker.
    expect(css).toMatch(new RegExp(String.raw`@media \(prefers-reduced-motion: no-preference\)\s*\{\s*`
      + String.raw`\.panel\[data-sidebar-right-opening\]\s*\{\s*${distance}\s*}\s*}`))
    expect(css.match(/--dsh-sidebar-width:/g)).toHaveLength(2)
  })

  it('starts docked items mounted by an opening at the closed position', () => {
    expect(css).toMatch(new RegExp(String.raw`@starting-style\s*\{\s*\.panel\[data-sidebar-right-opening\] ${host},[^{}]*\{`
      + String.raw`\s*transform: translateX\(var\(--dsh-sidebar-width\)\);\s*}\s*}`))
  })

  it('removes the open slide as well as the close slide for reduced motion', () => {
    expect(css).toMatch(new RegExp(String.raw`@media \(prefers-reduced-motion: reduce\)\s*\{[^{}]*`
      + String.raw`\.panel\[data-sidebar-right-open\] ${host}[^{}]*\{\s*transition: none;\s*}`))
  })

  it('draws the reveal glow inside a docked pane above sticky code banners, and outside a floating panel over its own shadow', () => {
    const pane = String.raw`\.panel :global\(\[data-dockkit-pane\]\[data-sidebar-right-flash\]\)`
    const float = String.raw`\.panel :global\(\[data-dockkit-float\]\[data-sidebar-right-flash\]\)`
    const layer = new RegExp(String.raw`${pane}::after\s*\{([^{}]*)}`).exec(css)?.[1] ?? ''
    expect(layer).toMatch(/content: '';\s*position: absolute;\s*inset: 0;\s*z-index: 7;\s*pointer-events: none;/)
    expect(layer).toMatch(/--sidebar-right-flash-from:\s*inset /)
    expect(css).toMatch(new RegExp(String.raw`${pane}\s*\{\s*position: relative;\s*}`))
    const panel = new RegExp(String.raw`${float}\s*\{(\s*--sidebar-right-flash-from[^{}]*)}`).exec(css)?.[1] ?? ''
    expect(panel).toMatch(/--sidebar-right-flash-from:\s*var\(--dsw-elevation-prominent\),/)
    expect(panel).toMatch(/--sidebar-right-flash-to:\s*var\(--dsw-elevation-prominent\),/)
  })
})

/** Read one stylesheet by path. @param relative - path from this spec's directory. @returns the file text. */
function read(relative: string): string {
  return readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')
}

/** The kit's rule for the first docked pane, as its own sheet writes it. */
const KIT_HAIRLINE = ".tabCell[data-dockkit-host='dock'][data-dockkit-column='0'] > .tabHost"

/** The fullscreen panel's override of that rule. */
const PANEL_RESET = ".panel[data-sidebar-right-panel='fullscreen']"
  + " :global([data-dockkit-host='dock'][data-dockkit-column='0'])"
  + " > :global([data-dockkit-column='0'][data-dockkit-pane])"

const dockkitCss = read('../../ui-dockkit/src/client/components/dockkit.module.css')

/**
 * Declarations of one exact selector, keyed by property.
 * @param sheet - stylesheet text.
 * @param selector - exact selector text.
 * @returns the normalized declarations, or undefined when the selector is absent.
 */
function declarations(sheet: string, selector: string): Map<string, string> | undefined {
  const withoutComments = sheet.replace(/\/\*[\s\S]*?\*\//g, ' ')
  for (const [, selectorList = '', body = ''] of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectorList.split(',').map(value => value.trim()).includes(selector)) continue
    const found = new Map<string, string>()
    for (const part of body.split(';')) {
      const colon = part.indexOf(':')
      if (colon === -1) continue
      found.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim().replace(/\s+/g, ' '))
    }
    return found
  }
  return undefined
}

/** The attribute selectors one selector lists, sorted. @param selector - selector text. @returns the `[name=value]` texts. */
function attributes(selector: string): string[] {
  return [...selector.matchAll(/\[[\w-]+=[^\]]+\]/g)].map(match => match[0]).sort()
}

describe('SidebarRight.module.css fullscreen docked-pane rule', () => {
  it('clears the first docked pane’s hairline while the panel is fullscreen', () => {
    expect(declarations(css, PANEL_RESET)?.get('border-left')).toBe('none')
  })

  it('names the pane by the attributes the kit’s own rule reads', () => {
    // The kit's sheet draws the line through its hashed class names; this sheet
    // cannot read them, so it repeats the cell's two attributes instead.
    expect(declarations(dockkitCss, KIT_HAIRLINE)?.get('border-left'))
      .toBe('0.5px solid var(--dsw-alias-border-l4)')
    expect(attributes(PANEL_RESET)).toEqual(expect.arrayContaining(attributes(KIT_HAIRLINE)))
    expect(PANEL_RESET).toContain(' > :global(')
  })

  it('removes the line in no other presentation', () => {
    // Push keeps it: that edge divides the panel from the conversation.
    const resets = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body = '']) => /border-left:\s*none/.test(body))
      .map(([, selectorList = '']) => selectorList.trim())
    expect(resets).toEqual([PANEL_RESET])
  })
})
