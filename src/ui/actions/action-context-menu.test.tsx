// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { defineActions } from "../../lib/actions/actions.js"
import { ActionProvider } from "./action-provider.js"
import { ActionContextMenu } from "./action-context-menu.js"

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(cleanup)
afterAll(() => vi.unstubAllGlobals())

interface Item {
  id: string
  name: string
  hidden?: boolean
}

describe("ActionContextMenu lazy resolution (#56)", () => {
  it("does not resolve action predicates while closed, and resolves on open", async () => {
    const visible = vi.fn((targets: readonly Item[]) => !targets[0]?.hidden)
    const disabledReason = vi.fn(() => null)
    const run = vi.fn()
    const actions = defineActions<Item>("item", [
      {
        id: "open",
        label: "Open",
        group: "open",
        visible,
        disabledReason,
        run,
      },
    ])
    const target: Item = { id: "1", name: "Hobart" }

    const { rerender } = render(
      <ActionProvider>
        <ActionContextMenu set={actions} targets={[target]} label={target.name}>
          <button type="button">Row</button>
        </ActionContextMenu>
      </ActionProvider>,
    )

    expect(visible).not.toHaveBeenCalled()
    expect(disabledReason).not.toHaveBeenCalled()

    rerender(
      <ActionProvider>
        <ActionContextMenu set={actions} targets={[target]} label="Hobart updated">
          <button type="button">Row</button>
        </ActionContextMenu>
      </ActionProvider>,
    )
    expect(visible).not.toHaveBeenCalled()

    fireEvent.contextMenu(screen.getByRole("button", { name: "Row" }))
    const item = await screen.findByRole("menuitem", { name: "Open" })
    expect(visible).toHaveBeenCalled()
    expect(disabledReason).toHaveBeenCalled()
    fireEvent.click(item)
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1))
  })

  it("cancels opening when every action is hidden at open time", () => {
    const onOpenChange = vi.fn()
    const visible = vi.fn(() => false)
    const actions = defineActions<Item>("item", [
      {
        id: "open",
        label: "Open",
        group: "open",
        visible,
        run: () => {},
      },
    ])

    render(
      <ActionContextMenu set={actions} targets={[{ id: "1", name: "Hobart" }]} label="Hobart" onOpenChange={onOpenChange}>
        <button type="button">Row</button>
      </ActionContextMenu>,
    )

    expect(visible).not.toHaveBeenCalled()
    fireEvent.contextMenu(screen.getByRole("button", { name: "Row" }))
    expect(visible).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.queryByRole("menu")).toBeNull()
  })
})
