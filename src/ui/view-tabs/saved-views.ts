import { useCallback, useMemo, useRef, useState } from "react"
import type { DataTableState } from "../data-table/types.js"
import { useControllable } from "../../lib/use-controllable.js"

/**
 * The part of a DataTable's state a saved view keeps: which rows (filters and search) and in
 * what order (sorting). Pagination and selection belong to whichever lens draws the rows.
 */
export type ViewQuery = Pick<DataTableState, "filters" | "sorting"> & { search?: string }

/** A named query a person can return to: "Open", "Overdue", "Mine". */
export interface SavedView<Query extends object = ViewQuery, Lens extends string = string> {
  /** Stable id, unique among the views. */
  id: string
  /** The tab's text. */
  label: string
  /** The rows the view shows and their order. */
  query: Query
  /** How the view draws its rows ("table", "board"): the host's own names. */
  lens?: Lens
  /**
   * Marks an exception view: while it matches any rows, its tab shows a dot of this tone, so the
   * views that need someone sit in the first row of the screen without a strip of cards above it.
   */
  attention?: "danger" | "warning"
  /** Shipped with the screen: people can edit and reset it but not delete it. */
  builtIn?: boolean
}

/** A saved view as the person sees it now: its working query and lens, and whether they differ from what was saved. */
export interface SavedViewState<Query extends object = ViewQuery, Lens extends string = string> extends SavedView<Query, Lens> {
  /** Rows the working query matches, when `count` was given. */
  count?: number
  /** The working query or lens differs from what was saved. */
  edited: boolean
}

export interface UseSavedViewsOptions<Query extends object, Lens extends string> {
  /** The saved views (controlled). Keep them in state and apply `onViewsChange`. */
  views?: readonly SavedView<Query, Lens>[]
  /** The views to start with (uncontrolled). At least one. */
  defaultViews?: readonly SavedView<Query, Lens>[]
  /** Called with the whole list after a save, save-as or delete. Persist it here. */
  onViewsChange?: (views: SavedView<Query, Lens>[]) => void
  /** The open view's id (controlled). */
  selectedId?: string
  /** The view open at first (uncontrolled). Default: the first view. */
  defaultSelectedId?: string
  /** Called when another view opens. */
  onSelectedIdChange?: (id: string) => void
  /** The lens of a view that names none. */
  defaultLens?: Lens
  /**
   * Rows a query matches, for each tab's count. For rows held in memory, count with
   * `localPage(rows, columns, { ...query, pagination }, search).count`; for a server, return the
   * figure it last reported, or leave this out and give `ViewTabs` counts from elsewhere.
   */
  count?: (query: Query) => number
  /** Whether two queries are the same. Default: the same JSON. */
  isEqual?: (a: Query, b: Query) => boolean
  /** The id of a view made with `saveAs`. Default: a time-based id. */
  createId?: () => string
}

export interface SavedViews<Query extends object, Lens extends string> {
  /** Every view with its working state, in order: give it to `ViewTabs`. */
  views: SavedViewState<Query, Lens>[]
  /** The open view. */
  selected: SavedViewState<Query, Lens>
  /** Opens another view. Each view keeps its unsaved edits while another is open. */
  select: (id: string) => void
  /** The open view's working query: what the lens should show. */
  query: Query
  /** Changes the working query (a filter, the search, the sort). Merges the fields given. */
  setQuery: (next: Partial<Query>) => void
  /** The open view's working lens. */
  lens: Lens | undefined
  setLens: (lens: Lens) => void
  /** Saves the working query and lens into the open view. */
  save: () => void
  /** Saves the working query and lens as a new view, opens it and returns its id. The open view goes back to what was saved. */
  saveAs: (label: string) => string
  /** Drops the open view's unsaved edits. */
  reset: () => void
  /** Deletes a view that is not `builtIn`. When it was open, the first view opens. */
  remove: (id: string) => void
}

interface Draft<Query, Lens> {
  query: Query
  lens: Lens | undefined
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Saved views over one collection: a list of named queries, the one open, and each view's
 * unsaved edits, kept per view so switching away and back loses nothing. Every lens (a
 * DataTable, a Kanban, a PivotGrid) reads the same `query`, so a view means the same rows
 * whichever way it is drawn. Pair it with `ViewTabs`.
 *
 * `views` and `selectedId` are controlled or uncontrolled; unsaved edits live in the hook.
 * The query type defaults to DataTable's filters, search and sorting.
 *
 * @example
 * const saved = useSavedViews({ defaultViews: VIEWS, defaultLens: "table", count: (query) => localPage(rows, columns, { ...query, pagination: ALL }).count })
 * const page = localPage(rows, columns, { ...saved.query, pagination }, search)
 */
export function useSavedViews<Query extends object = ViewQuery, Lens extends string = string>(
  options: UseSavedViewsOptions<Query, Lens>,
): SavedViews<Query, Lens> {
  const { defaultLens, count, isEqual = sameJson, createId = defaultId } = options
  const [views, setViews] = useControllable<readonly SavedView<Query, Lens>[]>(
    options.views,
    options.defaultViews ?? [],
    options.onViewsChange as ((next: readonly SavedView<Query, Lens>[]) => void) | undefined,
  )
  const first = views[0]
  if (!first) throw new Error("useSavedViews needs at least one view")
  const [selectedId, setSelectedId] = useControllable(options.selectedId, options.defaultSelectedId ?? first.id, options.onSelectedIdChange)
  const [drafts, setDrafts] = useState<Record<string, Draft<Query, Lens>>>({})

  const saved = views.find((view) => view.id === selectedId) ?? first
  const lensOf = (view: SavedView<Query, Lens>) => view.lens ?? defaultLens
  const draft = drafts[saved.id] ?? { query: saved.query, lens: lensOf(saved) }

  const states = useMemo(
    () =>
      views.map((view): SavedViewState<Query, Lens> => {
        const working = drafts[view.id]
        const query = working?.query ?? view.query
        return {
          ...view,
          // The count follows what the person is looking at, edits included.
          count: count?.(query),
          edited: Boolean(working && (!isEqual(working.query, view.query) || working.lens !== (view.lens ?? defaultLens))),
        }
      }),
    [views, drafts, count, isEqual, defaultLens],
  )

  // The callbacks below read the latest render, so they keep one identity.
  const latest = useRef({ saved, draft, views, defaultLens })
  latest.current = { saved, draft, views, defaultLens }

  const edit = useCallback((change: (draft: Draft<Query, Lens>) => Draft<Query, Lens>) => {
    const { saved, defaultLens } = latest.current
    setDrafts((current) => ({ ...current, [saved.id]: change(current[saved.id] ?? { query: saved.query, lens: saved.lens ?? defaultLens }) }))
  }, [])
  const setQuery = useCallback((next: Partial<Query>) => edit((draft) => ({ ...draft, query: { ...draft.query, ...next } })), [edit])
  const setLens = useCallback((lens: Lens) => edit((draft) => ({ ...draft, lens })), [edit])
  const drop = useCallback((id: string) => setDrafts(({ [id]: _dropped, ...rest }) => rest), [])
  const reset = useCallback(() => drop(latest.current.saved.id), [drop])
  const save = useCallback(() => {
    const { saved, draft } = latest.current
    setViews((current) => current.map((view) => (view.id === saved.id ? { ...view, query: draft.query, lens: draft.lens } : view)))
    drop(saved.id)
  }, [setViews, drop])
  const saveAs = useCallback(
    (label: string) => {
      const { saved, draft } = latest.current
      const id = createId()
      setViews((current) => [...current, { id, label, query: draft.query, ...(draft.lens === undefined ? {} : { lens: draft.lens }) }])
      drop(saved.id)
      setSelectedId(id)
      return id
    },
    [setViews, drop, setSelectedId, createId],
  )
  const remove = useCallback(
    (id: string) => {
      const { saved, views } = latest.current
      const target = views.find((view) => view.id === id)
      if (!target || target.builtIn) return
      const rest = views.filter((view) => view.id !== id)
      setViews(rest)
      drop(id)
      if (id === saved.id && rest[0]) setSelectedId(rest[0].id)
    },
    [setViews, drop, setSelectedId],
  )

  const selected = states.find((view) => view.id === saved.id) ?? states[0]!
  return {
    views: states,
    selected,
    select: setSelectedId,
    query: draft.query,
    setQuery,
    lens: draft.lens,
    setLens,
    save,
    saveAs,
    reset,
    remove,
  }
}

let made = 0
function defaultId() {
  made += 1
  return `view-${Date.now().toString(36)}-${made}`
}
