/**
 * The phone navigation slot AppShell and AppFrame share: the TabBar, whatever a page puts in
 * its place with TabBar.Override, and the height the workspace keeps clear of it.
 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { focusFirst } from "../lib/focus.js"
import { observeElementSize } from "../lib/resize-observer.js"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

interface TabBarOverrideEntry {
  id: string
  /** Something takes the bar's place; false only hides it. */
  filled: boolean
}

interface TabBarHostValue {
  /** Register a page's override; returns its removal. The newest one shows. */
  add: (entry: TabBarOverrideEntry) => () => void
  /** The override on show. */
  current: string | null
  /** Where its content renders. */
  target: HTMLElement | null
}

const TabBarHost = /* @__PURE__ */ createContext<TabBarHostValue | null>(null)

/** The slot's state for a shell. `content` finds the workspace that takes focus when the bar goes. */
export function useTabBarHost(content: string) {
  const slot = useRef<HTMLDivElement | null>(null)
  const [entries, setEntries] = useState<readonly TabBarOverrideEntry[]>([])
  const [target, setTarget] = useState<HTMLElement | null>(null)

  // Focus inside the slot moves to the workspace before what holds it is hidden or removed.
  const releaseFocus = useCallback(() => {
    const element = slot.current
    if (!element?.contains(document.activeElement)) return
    focusFirst([], element.parentElement?.querySelector<HTMLElement>(content))
  }, [content])
  const add = useCallback(
    (entry: TabBarOverrideEntry) => {
      releaseFocus()
      setEntries((current) => [...current, entry])
      return () => {
        releaseFocus()
        setEntries((current) => current.filter((item) => item !== entry))
      }
    },
    [releaseFocus]
  )
  const current = entries.at(-1) ?? null
  const value = useMemo<TabBarHostValue>(() => ({ add, current: current?.id ?? null, target }), [add, current, target])

  // The workspace keeps clear of the height the slot really has: large text, or a page action
  // taller than the bar, changes it. Until it is measured CSS assumes --bottombar-h.
  const measure = useRef<(() => void) | null>(null)
  const slotRef = useCallback((element: HTMLDivElement | null) => {
    measure.current?.()
    measure.current = null
    slot.current = element
    const root = element?.parentElement
    if (!element || !root) return
    const stop = observeElementSize(element, () => {
      const height = element.offsetHeight
      if (height) root.style.setProperty("--tabbar-occupied", `${height}px`)
      else root.style.removeProperty("--tabbar-occupied")
    })
    measure.current = () => {
      stop()
      root.style.removeProperty("--tabbar-occupied")
    }
  }, [])

  return { value, current, slotRef, setTarget }
}

/** Provides the slot to `TabBar.Override` anywhere in the shell. */
export function TabBarHostProvider({ host, children }: { host: ReturnType<typeof useTabBarHost>; children: ReactNode }) {
  return <TabBarHost.Provider value={host.value}>{children}</TabBarHost.Provider>
}

/** The attributes on the shell's root that reserve room for the slot. */
export function tabBarHostProps(host: ReturnType<typeof useTabBarHost>, tabBar: ReactNode) {
  const filled = host.current ? host.current.filled : Boolean(tabBar)
  return {
    // Set while the shell has a bar, shown or not: the TopBar's tabs give way to it (TopBar.nav).
    "data-has-tabbar": tabBar || filled ? "" : undefined,
    "data-tabbar-hidden": tabBar && !filled ? "" : undefined,
  }
}

/** The slot itself. The bar stays mounted while a page's action is in its place. */
export function TabBarSlot({ host, tabBar, className, region }: { host: ReturnType<typeof useTabBarHost>; tabBar: ReactNode; className: string; region?: "" | undefined }) {
  const { current, slotRef, setTarget } = host
  if (!tabBar && !current) return null
  return (
    <div ref={slotRef} className={className} data-focus-region={region}>
      {tabBar ? (
        <div className="fa-tabbar-host" hidden={Boolean(current)} inert={Boolean(current)}>
          {tabBar}
        </div>
      ) : null}
      <div ref={setTarget} className="fa-tabbar-override" hidden={!current?.filled} />
    </div>
  )
}

export interface TabBarOverrideProps {
  /** What takes the bar's place, such as the page's main action. Leave it out to hide the bar. */
  children?: ReactNode
}

/**
 * Put the current page's own bottom action where the phone tab bar is, or hide the bar when it
 * has no children. Render it anywhere inside an `AppShell` or `AppFrame`; unmounting it brings
 * the bar back. The workspace keeps clear of whatever is shown, and focus inside the bar moves
 * to the workspace first. The newest override shows when there are several. Like the bar it
 * shows on phones only, so keep the action in the page at wider widths. Outside a shell it
 * renders nothing.
 */
export function TabBarOverride({ children }: TabBarOverrideProps) {
  const host = useContext(TabBarHost)
  const id = useId()
  const filled = children !== undefined && children !== null && typeof children !== "boolean"
  const add = host?.add
  useIsoLayoutEffect(() => add?.({ id, filled }), [add, id, filled])
  if (!host?.target || host.current !== id || !filled) return null
  return createPortal(children, host.target)
}
