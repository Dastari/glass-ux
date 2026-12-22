/**
 * The toolbar search (R16.8, docs/data-filters.md §8): one query, matched on the server
 * against the table's identifying fields and combined with the column filters.
 */
import type { RowData } from "@tanstack/react-table"
import type { FilterCondition } from "../filters/types.js"

/** A searched field that is not one of the table's columns ("Code" on an organisation). */
export interface SearchFieldRef<T> {
  /** The server field name (PascalCase), matched with `Contains`. */
  field: string
  /** Read the value from a row, for fully loaded lists (`matchesSearch`, `searchRows`). */
  value?: (row: T) => unknown
}

// oxlint-disable-next-line typescript/no-explicit-any -- any row type by default: tables pass their own
export interface DataTableSearch<T extends RowData = any> {
  /**
   * The identifying fields the query matches, each with a `Contains` that ignores case (and,
   * for local rows, accents), any one of them enough. A string is a column id: its filter's `field` is the server field and
   * its accessor the local value. Columns the current column set does not have (a view
   * without that column) are skipped. `{ field, value }` adds a field that is not a column.
   */
  fields: ReadonlyArray<string | SearchFieldRef<T>>
  /** The empty field's hint: "Search name, serial, IP or user". Default "Search <noun.other>". */
  placeholder?: string
  /**
   * Replace the default `Or` of `Contains` with your own entry: a hand-written input
   * (`{ HostnameContains: query }`), or null when the query goes to an entity's search
   * resolver instead of the filter condition. Give `matches` too if a fully loaded list uses it.
   */
  toCondition?: (query: string) => FilterCondition | null
  /** Local matching for a custom `toCondition`: the rows the server would return. */
  matches?: (row: T, query: string) => boolean
  /**
   * Keyboard shortcut that focuses the search field from inside the table (default `"/"`).
   * Pass `false` to disable the built-in shortcut and hide its keycap.
   */
  shortcut?: string | false
  /**
   * Command id in an enclosing `KeymapProvider`. The keycap and `aria-keyshortcuts` follow
   * its current binding; when registered in the provider, the provider runs it instead of
   * the table's own key listener.
   */
  keymapId?: string
  /**
   * Where the search field is. `toolbar`: the table draws it. `external`: the table draws none,
   * and a field of yours, such as a `FloatingSearch`, runs the query through `controller`.
   * @defaultValue "toolbar"
   */
  placement?: "toolbar" | "external"
  /** The `controller` from `useDataTableSearch`, connecting the external field to this table. */
  controller?: DataTableSearchController
}

/** The table's side of an external search field: what `useDataTableSearch` reads. */
export interface DataTableSearchConnection {
  /** The query the table shows results for, "" when none. */
  value: string
  /** Run a query now; the table returns to its first page. */
  onChange: (query: string) => void
  /** The field's accessible name, from the table's noun. */
  label: string
  placeholder: string
  /** The keys that focus the field from inside the table. */
  shortcut?: string | false
  keymapId?: string
}

/** Joins an external search field to its table. Create it with `useDataTableSearch`; the table calls it. */
export interface DataTableSearchController {
  /** The table's current search, or null when it unmounts. */
  connect: (connection: DataTableSearchConnection | null) => void
  /** Focus the external field and select its text. */
  focus: () => void
}

/** Longest query kept (the URL and the server both see it). */
export const MAX_SEARCH_LENGTH = 200

/** The query as the server sees it: trimmed, capped, "" when there is none. */
export function normalizeSearch(value: unknown): string {
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  if (typeof value !== "string") return ""
  return value.trim().slice(0, MAX_SEARCH_LENGTH).trim()
}

/** How long typing must pause before the query runs (R16.8: 200–250 ms). */
export const SEARCH_DEBOUNCE_MS = 220
