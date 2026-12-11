// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { RecordPane, useRecordStepper } from "./index.js"

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
})
afterEach(cleanup)
afterAll(() => vi.unstubAllGlobals())

describe("useRecordStepper", () => {
  it("steps within the order and advances past an acted record", () => {
    const open = vi.fn()
    const { result } = renderHook(() => useRecordStepper(["a", "b", "c"], "b", open))
    expect(result.current).toMatchObject({ index: 1, total: 3, hasPrevious: true, hasNext: true })
    act(() => result.current.next())
    expect(open).toHaveBeenLastCalledWith("c")
    act(() => result.current.advance("c"))
    expect(open).toHaveBeenLastCalledWith("b")
    act(() => result.current.advance("zz"))
    expect(open).toHaveBeenLastCalledWith(null)
  })

  it("reports a record outside the order", () => {
    const { result } = renderHook(() => useRecordStepper(["a"], "x", () => {}))
    expect(result.current).toMatchObject({ index: -1, hasPrevious: false, hasNext: false })
  })
})

function Queue({ onClose = () => {}, onApprove = () => {} }: { onClose?: () => void; onApprove?: (id: string) => void }) {
  const ids = ["a", "b", "c"]
  const [openId, setOpenId] = useState<string | null>("a")
  const stepper = useRecordStepper(ids, openId, setOpenId)
  if (!openId) return <p>Closed</p>
  return (
    <RecordPane
      title={`Record ${openId.toUpperCase()}`}
      stepper={stepper}
      onClose={onClose}
      actions={[{ id: "approve", label: "Approve", shortcut: "a", onRun: () => { stepper.advance(openId); onApprove(openId) } }]}
    >
      <input aria-label="Note" />
    </RecordPane>
  )
}

describe("RecordPane", () => {
  it("steps with J and K, runs shortcuts and closes on Escape", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onApprove = vi.fn()
    render(<Queue onClose={onClose} onApprove={onApprove} />)
    const pane = screen.getByRole("region", { name: "Record" })
    expect(pane.textContent).toContain("1 of 3")
    act(() => pane.focus())
    await user.keyboard("j")
    expect(screen.getByRole("heading", { name: "Record B" })).toBeTruthy()
    await user.keyboard("k")
    expect(screen.getByRole("heading", { name: "Record A" })).toBeTruthy()
    await user.keyboard("a")
    expect(onApprove).toHaveBeenCalledWith("a")
    expect(screen.getByRole("heading", { name: "Record B" })).toBeTruthy()
    // Typing in a field is not a shortcut.
    await user.click(screen.getByRole("textbox", { name: "Note" }))
    await user.keyboard("j")
    expect(screen.getByRole("heading", { name: "Record B" })).toBeTruthy()
    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalled()
  })

  it("disables previous at the start", () => {
    render(<Queue />)
    expect(screen.getByRole("button", { name: "Previous record" }).getAttribute("aria-disabled")).toBe("true")
  })
})
