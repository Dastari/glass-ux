// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { FloatingSearch, SearchField } from "../../input/index.js"
import { TooltipProvider } from "../../tooltip/index.js"
import { DataTable, useDataTableSearch, type DataTableColumn, type DataTableState } from "../index.js"

interface Row {
  id: string
  name: string
}
const columns: DataTableColumn<Row>[] = [{ id: "name", header: "Name", accessorKey: "name" }]
const rows: Row[] = [{ id: "1", name: "Hobart" }]

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  cleanup()
})
afterAll(() => vi.unstubAllGlobals())

function Screen({ onState, table = true, floating = false }: { onState?: (state: DataTableState) => void; table?: boolean; floating?: boolean }) {
  const search = useDataTableSearch()
  const Field = floating ? FloatingSearch : SearchField
  return (
    <TooltipProvider>
      {table ? (
        <DataTable
          columns={columns}
          rows={rows}
          rowCount={100}
          getRowId={(row) => row.id}
          noun={{ one: "order", other: "orders" }}
          defaultState={{ pagination: { pageIndex: 2, pageSize: 25 } }}
          onStateChange={onState}
          search={{ fields: ["name"], placement: "external", controller: search.controller }}
        />
      ) : null}
      <Field {...search.fieldProps} />
      <output>{search.query}</output>
    </TooltipProvider>
  )
}

describe("useDataTableSearch (#82)", () => {
  it("draws no toolbar field, names the external one, and returns to page 1 after the pause", () => {
    const onState = vi.fn()
    render(<Screen onState={onState} floating />)
    const input = screen.getByRole("searchbox", { name: "Search orders" })
    fireEvent.change(input, { target: { value: "ho" } })
    act(() => void vi.advanceTimersByTime(200))
    expect(onState).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(40))
    expect(onState).toHaveBeenCalledTimes(1)
    expect(onState.mock.calls[0]![0]).toMatchObject({ search: "ho", pagination: { pageIndex: 0 } })
    expect(document.querySelector("output")).toHaveTextContent("ho")
  })

  it("commits at once on Enter, blur and Clear", () => {
    const onState = vi.fn()
    render(<Screen onState={onState} />)
    const input = screen.getByRole("searchbox")
    fireEvent.change(input, { target: { value: "a" } })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(onState).toHaveBeenCalledTimes(1)
    fireEvent.change(input, { target: { value: "ab" } })
    fireEvent.blur(input)
    expect(onState).toHaveBeenCalledTimes(2)
    fireEvent.keyDown(input, { key: "Escape" })
    expect(onState.mock.calls[2]![0]).toMatchObject({ search: "" })
  })

  it("focuses the external field with / inside the table", () => {
    render(<Screen />)
    fireEvent.keyDown(screen.getByRole("grid"), { key: "/" })
    expect(screen.getByRole("searchbox")).toHaveFocus()
  })

  it("keeps a query typed before the table mounts", () => {
    const onState = vi.fn()
    const view = render(<Screen onState={onState} table={false} />)
    const input = screen.getByRole("searchbox")
    fireEvent.change(input, { target: { value: "ho" } })
    fireEvent.keyDown(input, { key: "Enter" })
    view.rerender(<Screen onState={onState} />)
    expect(onState.mock.calls[0]![0]).toMatchObject({ search: "ho" })
    expect(input).toHaveValue("ho")
  })
})
