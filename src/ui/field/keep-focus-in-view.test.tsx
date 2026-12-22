// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Field } from "./index.js"

/** jsdom lays nothing out: give the viewport, the message slot and the focused input boxes. */
const boxes = { slot: 48, input: { top: 0, height: 40 } }
const scrolled = vi.fn()

beforeEach(() => {
  scrolled.mockReset()
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal("innerHeight", 600)
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolled(this)
  }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const { top, height } = this.tagName === "INPUT" ? boxes.input : { top: 0, height: this.className.includes("message-slot") ? boxes.slot : 0 }
    return { top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) }
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const form = (error?: string) => (
  <>
    <Field label="Order number" error={error}>
      <span />
    </Field>
    <input aria-label="Below" />
  </>
)

function failAbove() {
  const { rerender } = render(form())
  screen.getByRole("textbox", { name: "Below" }).focus()
  rerender(form("Use a number that is not already taken by another order"))
}

describe("a wrapped error above the focused control", () => {
  it("brings the control back when the growth pushed it out of view", () => {
    boxes.input.top = 580 // It ended at 572 before the 48px message pushed it to 620.
    failAbove()
    expect(scrolled).toHaveBeenCalledWith(screen.getByRole("textbox", { name: "Below" }))
  })

  it("leaves a control that is still in view, or was already scrolled away", () => {
    boxes.input.top = 300
    failAbove()
    cleanup()
    boxes.input.top = 900
    failAbove()
    expect(scrolled).not.toHaveBeenCalled()
  })
})
