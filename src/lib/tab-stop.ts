/**
 * A composite widget's roving tab stop, handed to the controls drawn inside one of its items.
 *
 * A DataTable row is one tab stop: only the active row, and the controls inside it, are in the
 * Tab order. Its cells provide the row's tab index here, and Button, Link and ButtonLink take it
 * when they have no `tabIndex` of their own, so a CopyButton in a cell is reached by Tab from
 * its row without putting every row's copy of it in the Tab order.
 */
import { createContext, useContext } from "react"

/** 0 inside the active item, -1 inside the others; undefined outside a composite widget. */
export const TabStopContext = /* @__PURE__ */ createContext<0 | -1 | undefined>(undefined)

/** The tab index for a control: its own when it sets one, otherwise its item's. */
export function useTabStop(own?: number): number | undefined {
  const inherited = useContext(TabStopContext)
  return own ?? inherited
}
