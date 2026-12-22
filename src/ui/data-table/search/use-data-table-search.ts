import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { useAriaShortcut } from "../../kbd/index.js"
import { useCommandKeys } from "../../keymap/context.js"
import type { SearchFieldProps } from "../../input/index.js"
import { useDataTableMessages } from "../use-messages.js"
import type { DataTableSearchConnection, DataTableSearchController } from "./types.js"
import { useSearchText } from "./use-search-text.js"

/** What `useDataTableSearch` returns. */
export interface DataTableSearchField {
  /** Pass to the table: `search={{ …, placement: "external", controller }}`. */
  controller: DataTableSearchController
  /** Spread on a `SearchField` or `FloatingSearch`: value, name, placeholder, limits and events. */
  fieldProps: SearchFieldProps
  /** The query the table shows results for, "" when none. */
  query: string
}

/** What the field needs to know about the table; everything else is read when it is used. */
const SHOWN = ["value", "label", "placeholder", "shortcut", "keymapId"] as const

function createConnection() {
  let table: DataTableSearchConnection | null = null
  let shown: DataTableSearchConnection | null = null
  /** A query committed before the table mounted, for it to run when it does. */
  let waiting: string | undefined
  const listeners = new Set<() => void>()
  const show = (next: DataTableSearchConnection) => {
    const before = shown
    if (before && SHOWN.every((key) => before[key] === next[key])) return
    shown = next
    for (const listener of listeners) listener()
  }
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    read: () => shown,
    connect: (next: DataTableSearchConnection | null) => {
      table = next
      if (!next) return
      const query = waiting
      waiting = undefined
      if (query === undefined || query === next.value) return show(next)
      show({ ...next, value: query })
      next.onChange(query)
    },
    change: (query: string) => {
      if (table) table.onChange(query)
      else waiting = query
    },
  }
}

/**
 * Run a DataTable's search from a field outside its toolbar, such as a `FloatingSearch` beside
 * the phone tab bar. The field behaves as the toolbar's does: typing waits 220 ms, Enter and
 * leaving the field run the query at once, and the table returns to its first page and announces
 * the results. `/` inside the table focuses it. The table keeps the `search` state, whether
 * controlled or its own. Use one hook for each table.
 *
 * ```tsx
 * const search = useDataTableSearch()
 * <DataTable {...table} search={{ fields: ["name"], placement: "external", controller: search.controller }} />
 * <FloatingSearch {...search.fieldProps} />
 * ```
 */
export function useDataTableSearch(): DataTableSearchField {
  const m = useDataTableMessages()
  const [connection] = useState(createConnection)
  const table = useSyncExternalStore(connection.subscribe, connection.read, () => null)
  const input = useRef<HTMLInputElement>(null)
  const label = table?.label ?? m.searchRows(m.rows)
  const query = table?.value ?? ""
  const text = useSearchText({ value: query, onChange: connection.change, label, placeholder: table?.placeholder ?? label })
  const keys = useCommandKeys(table?.keymapId, table?.shortcut === false ? undefined : (table?.shortcut ?? "/"))
  const ariaKeyshortcuts = useAriaShortcut(keys)
  const focus = useCallback(() => {
    input.current?.focus()
    input.current?.select()
  }, [])
  const controller = useMemo<DataTableSearchController>(() => ({ connect: connection.connect, focus }), [connection, focus])
  return { controller, query, fieldProps: { ...text, ref: input, "aria-keyshortcuts": ariaKeyshortcuts } }
}
