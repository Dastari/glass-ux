import { createContext, type ReactNode } from "react"

/**
 * Internal: what AppFrame puts at the start of its TopBar (its SidebarTrigger), in place of
 * AppShell's drawer toggle. A module of its own, so TopBar does not load the sidebar.
 */
export const TopBarLeadingContext = /* @__PURE__ */ createContext<ReactNode>(null)
