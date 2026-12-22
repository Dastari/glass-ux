// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Input } from "../input/index.js"
import { Field } from "./index.js"

const ERROR = "Use a number that is not already taken by another order"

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
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const line = () => document.querySelector<HTMLElement>(".fa-field-message")!
const text = () => document.querySelector<HTMLElement>(".fa-field-message-text")!

describe("Field messageLines", () => {
  it("describes the control with the whole error, whatever the lines", () => {
    for (const lines of [undefined, 1, 2, Number.POSITIVE_INFINITY]) {
      render(
        <Field label="Order number" error={ERROR} messageLines={lines}>
          <Input />
        </Field>,
      )
      const ids = screen.getByRole("textbox", { name: "Order number" }).getAttribute("aria-describedby")?.split(" ") ?? []
      expect(ids.map((id) => document.getElementById(id)?.textContent).join(" ")).toContain(ERROR)
      cleanup()
    }
  })

  it("lets the field decide by default, and takes one line, some or all", () => {
    const field = (lines?: number) => (
      <Field label="Order number" error={ERROR} messageLines={lines}>
        <Input />
      </Field>
    )
    const { rerender } = render(field())
    expect(line().dataset.wrap).toBe("auto")
    rerender(field(1))
    expect(line().dataset.wrap).toBeUndefined()
    expect(text().dataset.lines).toBeUndefined()
    rerender(field(3))
    expect(text().dataset.lines).toBe("3")
    rerender(field(Number.POSITIVE_INFINITY))
    expect(line().dataset.wrap).toBe("all")
  })
})
