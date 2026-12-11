// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useSavedViews, type SavedView } from "./saved-views.js"

type Query = { search: string; filters: { id: string; value: unknown }[]; sorting: { id: string; desc: boolean }[] }

const VIEWS: SavedView<Query, "table" | "board">[] = [
  { id: "open", label: "Open", builtIn: true, query: { search: "", filters: [], sorting: [] } },
  { id: "late", label: "Late", attention: "danger", lens: "board", query: { search: "late", filters: [], sorting: [] } },
]

const ROWS = ["alpha", "late bravo", "late charlie"]
const count = (query: Query) => ROWS.filter((row) => row.includes(query.search)).length

describe("useSavedViews", () => {
  it("counts each view and keeps edits per view", () => {
    const { result } = renderHook(() => useSavedViews({ defaultViews: VIEWS, defaultLens: "table", count }))
    expect(result.current.views.map((view) => view.count)).toEqual([3, 2])
    expect(result.current.lens).toBe("table")

    act(() => result.current.setQuery({ search: "bravo" }))
    expect(result.current.selected.edited).toBe(true)
    expect(result.current.views[0]!.count).toBe(1)

    act(() => result.current.select("late"))
    expect(result.current.lens).toBe("board")
    expect(result.current.query.search).toBe("late")
    act(() => result.current.select("open"))
    expect(result.current.query.search).toBe("bravo")

    act(() => result.current.reset())
    expect(result.current.selected.edited).toBe(false)
    expect(result.current.query.search).toBe("")
  })

  it("an edit back to the saved query is not an edit", () => {
    const { result } = renderHook(() => useSavedViews({ defaultViews: VIEWS }))
    act(() => result.current.setQuery({ search: "x" }))
    act(() => result.current.setQuery({ search: "" }))
    expect(result.current.selected.edited).toBe(false)
  })

  it("saves, saves as and removes, reporting the list", () => {
    const onViewsChange = vi.fn()
    let id = 0
    const { result } = renderHook(() => useSavedViews({ defaultViews: VIEWS, defaultLens: "table", onViewsChange, createId: () => `made-${++id}` }))

    act(() => result.current.setLens("board"))
    act(() => result.current.save())
    expect(result.current.views[0]!.lens).toBe("board")
    expect(result.current.selected.edited).toBe(false)
    expect(onViewsChange).toHaveBeenCalledTimes(1)

    act(() => result.current.setQuery({ search: "charlie" }))
    act(() => void result.current.saveAs("Charlie"))
    expect(result.current.selected.id).toBe("made-1")
    expect(result.current.query.search).toBe("charlie")
    // The view it came from went back to what was saved.
    expect(result.current.views[0]!.edited).toBe(false)

    act(() => result.current.remove("open"))
    expect(result.current.views).toHaveLength(3)
    act(() => result.current.remove("made-1"))
    expect(result.current.views.map((view) => view.id)).toEqual(["open", "late"])
    expect(result.current.selected.id).toBe("open")
  })

  it("follows controlled views and selection", () => {
    const onSelectedIdChange = vi.fn()
    const { result, rerender } = renderHook(({ selectedId }) => useSavedViews({ views: VIEWS, selectedId, onSelectedIdChange }), { initialProps: { selectedId: "open" } })
    act(() => result.current.select("late"))
    expect(onSelectedIdChange).toHaveBeenCalledWith("late")
    expect(result.current.selected.id).toBe("open")
    rerender({ selectedId: "late" })
    expect(result.current.selected.id).toBe("late")
  })
})
