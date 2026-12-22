// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Segmented } from "./segmented.js"

const OPTIONS = [
  { value: "customers", label: "Customers" },
  { value: "contacts", label: "Site contacts" },
]
let room = 0

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => room)
  // Every off-screen segment is 100 px wide.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 100, height: 20, top: 0, left: 0, right: 100, bottom: 20, x: 0, y: 0, toJSON: () => ({}) })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("Segmented block", () => {
  it("stays in a row while every label fits its share", () => {
    room = 210
    render(<Segmented block aria-label="People" options={OPTIONS} />)
    expect(screen.getByRole("group", { name: "People" }).hasAttribute("data-stacked")).toBe(false)
  })

  it("stacks when a label does not, with its names, state and choice unchanged", () => {
    room = 180
    const change = vi.fn()
    render(<Segmented block aria-label="People" options={OPTIONS} onValueChange={change} />)
    expect(screen.getByRole("group", { name: "People" }).hasAttribute("data-stacked")).toBe(true)
    expect(screen.getByRole("button", { name: "Customers" }).getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(screen.getByRole("button", { name: "Site contacts" }))
    expect(change).toHaveBeenCalledWith("contacts")
  })

  it("stacks a read-only answer too, and never a control that is not a block", () => {
    room = 180
    const { rerender } = render(<Segmented block readOnly aria-label="People" options={OPTIONS} />)
    expect(screen.getByRole("radiogroup").hasAttribute("data-stacked")).toBe(true)
    rerender(<Segmented aria-label="People" options={OPTIONS} collapse="none" />)
    expect(screen.getByRole("group").hasAttribute("data-stacked")).toBe(false)
  })
})
