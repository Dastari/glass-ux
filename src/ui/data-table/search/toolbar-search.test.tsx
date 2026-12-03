// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { KeymapProvider } from "../../keymap/index.js"
import { TooltipProvider } from "../../tooltip/index.js"
import { DataTable, type DataTableColumn } from "../index.js"

interface Row {
  id: string
  name: string
}

const columns: DataTableColumn<Row>[] = [{ id: "name", header: "Name", accessorKey: "name" }]
const rows: Row[] = [{ id: "1", name: "Hobart" }]

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(cleanup)
afterAll(() => vi.unstubAllGlobals())

describe("DataTable search shortcut & keymap integration (#57)", () => {
  it("reads the keycap and aria-keyshortcuts from KeymapProvider when keymapId is set", () => {
    render(
      <TooltipProvider>
        <KeymapProvider keymap={{ "table.search": ["mod+f"] }}>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.id}
            search={{ fields: ["name"], keymapId: "table.search" }}
          />
        </KeymapProvider>
      </TooltipProvider>,
    )

    const input = screen.getByRole("searchbox", { name: "Search rows" })
    expect(input).toHaveAttribute("aria-keyshortcuts", "Control+F")

    const inside = screen.getByText("1 row")
    // Default `/` no longer focuses the field once rebound.
    fireEvent.keyDown(inside, { key: "/" })
    expect(document.activeElement).not.toBe(input)

    // The rebound key focuses the search field.
    fireEvent.keyDown(inside, { key: "f", ctrlKey: true })
    expect(document.activeElement).toBe(input)
  })

  it("hides the keycap and disables `/` when search.shortcut is false", () => {
    render(
      <TooltipProvider>
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          search={{ fields: ["name"], shortcut: false }}
        />
      </TooltipProvider>,
    )

    const input = screen.getByRole("searchbox", { name: "Search rows" })
    expect(input).not.toHaveAttribute("aria-keyshortcuts")
    const inside = screen.getByText("1 row")
    fireEvent.keyDown(inside, { key: "/" })
    expect(document.activeElement).not.toBe(input)
  })
})
