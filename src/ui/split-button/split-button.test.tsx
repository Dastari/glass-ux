// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Menu } from "../menu/index.js"
import { SplitButton } from "./split-button.js"

afterEach(cleanup)

describe("SplitButton", () => {
  it("runs the main action from the main half and names the menu half after it", () => {
    const send = vi.fn()
    render(
      <SplitButton variant="primary" onClick={send} menu={<Menu.Item>Send later</Menu.Item>}>
        Send
      </SplitButton>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Send" }))
    expect(send).toHaveBeenCalledOnce()
    const trigger = screen.getByRole("button", { name: "More options for Send" })
    expect(trigger).toHaveAttribute("aria-haspopup", "menu")
    expect(trigger).toHaveAttribute("data-variant", "primary")
    expect(trigger.closest(".fa-btn-group")).toHaveAttribute("data-attached")
  })

  it("opens the menu and runs an alternative", async () => {
    const later = vi.fn()
    render(
      <SplitButton defaultOpen menu={<Menu.Item onClick={later}>Send later</Menu.Item>}>
        Send
      </SplitButton>,
    )
    fireEvent.click(await screen.findByRole("menuitem", { name: "Send later" }))
    expect(later).toHaveBeenCalledOnce()
  })

  it("falls back to a generic menu name and accepts menuLabel", () => {
    const { rerender } = render(<SplitButton aria-label="Send" icon={<span />} menu={<Menu.Item>Later</Menu.Item>} />)
    expect(screen.getByRole("button", { name: "More options" })).toBeInTheDocument()
    rerender(<SplitButton menuLabel="Schedule" menu={<Menu.Item>Later</Menu.Item>}>Send</SplitButton>)
    expect(screen.getByRole("button", { name: "Schedule" })).toBeInTheDocument()
  })

  it("disables both halves, or only the menu", () => {
    const { rerender } = render(<SplitButton disabled menu={<Menu.Item>Later</Menu.Item>}>Send</SplitButton>)
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "More options for Send" })).toBeDisabled()
    rerender(<SplitButton menuDisabled menu={<Menu.Item>Later</Menu.Item>}>Send</SplitButton>)
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "More options for Send" })).toBeDisabled()
  })
})
