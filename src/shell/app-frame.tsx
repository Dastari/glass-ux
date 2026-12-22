/**
 * AppFrame — an application frame without a rail: a full-width TopBar on the canvas, a
 * Sidebar docked flush along the edge under it, the workspace (SidebarInset) beside it, and
 * the phone TabBar floating over the bottom of the workspace.
 *
 *   "top  top"        row 1: the TopBar, with the SidebarTrigger at its start
 *   "side work"       row 2: the provider's flex row, the Sidebar and SidebarInset
 *
 * It is a SidebarProvider (and takes its props), so the sidebar's state, remembered width
 * and phone sheet, the trigger in the bar and `useSidebar()` all work across the frame.
 */
import type { ReactNode } from "react"
import { cx } from "../lib/cx.js"
import { SidebarProvider, SidebarTrigger, type SidebarProviderProps } from "../ui/sidebar/index.js"
import { TopBarLeadingContext } from "./frame-context.js"
import { TabBarHostProvider, TabBarSlot, tabBarHostProps, useTabBarHost } from "./tab-bar-host.js"

export interface AppFrameProps extends SidebarProviderProps {
  /** The TopBar, across the full width above the sidebar. */
  topBar: ReactNode
  /**
   * Keep the top bar on phones. Set `false` when the screens carry a `PhoneNavBar`: below 48rem the
   * top bar gives its row to the workspace and the PhoneNavBar takes the top safe area. The
   * top bar's own controls, the sidebar trigger included, then need a place on a screen.
   * @defaultValue true
   */
  phoneTopBar?: boolean
  /**
   * Phone navigation (a TabBar, or a TabBar.Dock). Below 48rem it floats over the bottom of the frame, and the
   * workspace reserves its height at the end so the last content scrolls clear of it. Hidden
   * at wider widths, where the sidebar carries the navigation. A page replaces or hides it with
   * `TabBar.Override`.
   */
  tabBar?: ReactNode
  /**
   * Put a SidebarTrigger at the start of the TopBar, at every width: it collapses and expands
   * the docked sidebar and opens the phone sheet.
   * @defaultValue true
   */
  sidebarTrigger?: boolean
  /** A Sidebar (normally `variant="sidebar"`) and the SidebarInset beside it. */
  children?: ReactNode
}

/**
 * A full-width TopBar above a Sidebar docked flush under it, with the workspace beside the
 * sidebar and a TabBar on phones. Give it a definite height (`100dvh` for an application);
 * the document never scrolls. Docked here, a `variant="sidebar"` Sidebar draws only its
 * inner-edge divider.
 *
 * ```tsx
 * <AppFrame storageKey="planner.sidebar" className="h-dvh" topBar={<TopBar scope={…} nav={…} account={…} />} tabBar={<TabBar.Root>…</TabBar.Root>}>
 *   <Sidebar resizable aria-label="Planner">…<Sidebar.Rail /></Sidebar>
 *   <SidebarInset>…</SidebarInset>
 * </AppFrame>
 * ```
 */
export function AppFrame({ topBar, phoneTopBar = true, tabBar, sidebarTrigger = true, className, children, ...rest }: AppFrameProps) {
  const tabBarHost = useTabBarHost(".fa-sidebar-inset")
  return (
    <TabBarHostProvider host={tabBarHost}>
    <SidebarProvider {...rest} className={cx("fa-frame", className)} data-phone-topbar={phoneTopBar ? undefined : "hidden"} {...tabBarHostProps(tabBarHost, tabBar)}>
      <div className="fa-frame-top">
        <TopBarLeadingContext value={sidebarTrigger ? <SidebarTrigger size="md" className="fa-shell-topbar-frame-toggle" /> : null}>
          {topBar}
        </TopBarLeadingContext>
      </div>
      <div className="fa-frame-body">{children}</div>
      <TabBarSlot host={tabBarHost} tabBar={tabBar} className="fa-frame-tabbar" />
    </SidebarProvider>
    </TabBarHostProvider>
  )
}
