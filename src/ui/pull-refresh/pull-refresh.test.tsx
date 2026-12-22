// @vitest-environment jsdom
import { act, cleanup, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { PullRefresh, type PullRefreshHandle } from "./index.js"

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(cleanup)

const region = () => screen.getByRole("region", { name: "Orders" })
const at = (x: number, y: number) => ({ touches: [{ clientX: x, clientY: y }], cancelable: true })

function pull(target: Element, distance: number, x = 0) {
  fireEvent.touchStart(target, at(0, 0))
  const move = createEvent.touchMove(target, at(x, Math.sign(distance) * 10))
  fireEvent(target, move)
  fireEvent.touchMove(target, at(x, distance))
  fireEvent.touchEnd(target, { touches: [] })
  return move.defaultPrevented
}

describe("PullRefresh", () => {
  it("refreshes past the threshold and stops the browser's own pull", async () => {
    const onRefresh = vi.fn(async () => {})
    render(<PullRefresh aria-label="Orders" onRefresh={onRefresh}><p>Row</p></PullRefresh>)
    expect(pull(screen.getByText("Row"), 40)).toBe(true)
    expect(onRefresh).not.toHaveBeenCalled()
    await act(async () => void pull(screen.getByText("Row"), 300))
    expect(onRefresh).toHaveBeenCalledOnce()
  })

  it("does not start away from the top, sideways, upwards or when disabled", () => {
    const onRefresh = vi.fn()
    const { rerender } = render(<PullRefresh aria-label="Orders" onRefresh={onRefresh}><p>Row</p></PullRefresh>)
    const row = screen.getByText("Row")
    region().scrollTop = 40
    expect(pull(row, 300)).toBe(false)
    region().scrollTop = 0
    fireEvent.scroll(region())
    expect(pull(row, 300, 200)).toBe(false)
    expect(pull(row, -300)).toBe(false)
    rerender(<PullRefresh aria-label="Orders" disabled onRefresh={onRefresh}><p>Row</p></PullRefresh>)
    expect(pull(row, 300)).toBe(false)
    expect(onRefresh).not.toHaveBeenCalled()
  })

  it("leaves the drag to a sheet, a control that takes drags, and scrolled content inside", () => {
    const onRefresh = vi.fn()
    const list = (
      <PullRefresh aria-label="Orders" onRefresh={onRefresh}>
        <p>Row</p>
        <div style={{ touchAction: "none" }}>Handle</div>
        <div data-testid="inner"><span>Inner</span></div>
      </PullRefresh>
    )
    const { rerender } = render(list)
    expect(pull(screen.getByText("Handle"), 300)).toBe(false)
    screen.getByTestId("inner").scrollTop = 5
    expect(pull(screen.getByText("Inner"), 300)).toBe(false)
    rerender(<div className="fa-dialog" data-edge="bottom">{list}</div>)
    expect(pull(screen.getByText("Row"), 300)).toBe(false)
    expect(onRefresh).not.toHaveBeenCalled()
  })

  it("keeps rows and focus, marks the region busy, and announces both ends", async () => {
    let finish = () => {}
    const actions = createRef<PullRefreshHandle>()
    render(
      <PullRefresh aria-label="Orders" actionsRef={actions} onRefresh={() => new Promise<void>((resolve) => { finish = resolve })}>
        <button type="button">Row</button>
      </PullRefresh>
    )
    const row = screen.getByRole("button", { name: "Row" })
    row.focus()
    act(() => void actions.current!.refresh())
    expect(region().getAttribute("aria-busy")).toBe("true")
    expect(document.activeElement).toBe(row)
    await expect(actions.current!.refresh()).resolves.toBe(false)
    await waitFor(() => expect(document.querySelector("[data-fa-announcer]")?.textContent).toContain("Refreshing"))
    await act(async () => finish())
    expect(region().hasAttribute("aria-busy")).toBe(false)
    expect(screen.getByRole("button", { name: "Row" })).toBe(row)
    await waitFor(() => expect(document.querySelector("[data-fa-announcer]")?.textContent).toContain("Refreshed"))
  })

  it("reports a failure with Try again, and returns focus to the region", async () => {
    const error = new Error("Offline")
    const onError = vi.fn()
    const onRefresh = vi.fn().mockRejectedValueOnce(error).mockResolvedValue(undefined)
    render(<PullRefresh aria-label="Orders" onRefresh={onRefresh} onError={onError}><p>Row</p></PullRefresh>)
    await act(async () => screen.getByRole("button", { name: "Refresh" }).click())
    expect(onError).toHaveBeenCalledWith(error)
    expect(screen.getByText("Couldn’t refresh")).toBeTruthy()
    await act(async () => screen.getByRole("button", { name: "Try again" }).click())
    expect(onRefresh).toHaveBeenCalledTimes(2)
    expect(screen.queryByText("Couldn’t refresh")).toBeNull()
    expect(document.activeElement).toBe(region())
  })
})
