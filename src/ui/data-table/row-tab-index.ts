import { useContext } from "react";
import { TabStopContext } from "../../lib/tab-stop.js";

/**
 * The tab index for a control of your own inside a DataTable cell: 0 in the active row, -1 in
 * the others, and undefined outside a table. The table is one tab stop: Tab from the active row
 * reaches the controls in it, then leaves the table. Button, Link, ButtonLink and the controls
 * built on them (CopyButton among them) already take it; give it to other focusable elements.
 *
 * @example
 * function SerialCell({ serial }: { serial: string }) {
 *   const tabIndex = useRowTabIndex();
 *   return <a href={`/devices/${serial}`} tabIndex={tabIndex}>{serial}</a>;
 * }
 */
export function useRowTabIndex(): 0 | -1 | undefined {
  return useContext(TabStopContext);
}
