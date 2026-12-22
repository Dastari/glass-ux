// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Button } from "../ui/button/index.js"
import { AppFrame } from "./app-frame.js"
import { BottomActions } from "./bottom-actions.js"
import { PhoneNavBar } from "./phone-nav-bar.js"
import { TabBar } from "./tab-bar.js"

let phone = true
const media = new Set<() => void>()
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === "(width < 48rem)" && phone
    },
    addEventListener: (_: string, listener: () => void) => media.add(listener),
    removeEventListener: (_: string, listener: () => void) => media.delete(listener),
  }))
})
const resize = (next: boolean) =>
  act(() => {
    phone = next
    for (const listener of Array.from(media)) listener()
  })
afterEach(() => {
  cleanup()
  phone = true
})
afterAll(() => vi.unstubAllGlobals())

const barOf = (root: HTMLElement) => root.querySelector<HTMLElement>(".fa-phone-nav")!

describe("PhoneNavBar", () => {
  it("has one real heading; the compact title is hidden from assistive technology", () => {
    const { container } = render(<PhoneNavBar title="Orders" back={{ label: "Home", href: "/" }} />)
    expect(screen.getAllByRole("heading", { name: "Orders", level: 1 })).toHaveLength(1)
    expect(container.querySelector(".fa-phone-nav-title")?.getAttribute("aria-hidden")).toBe("true")
    expect(screen.getByRole("link", { name: "Back to Home" }).textContent).toBe("Home")
  })

  it("renders your router's link, and a button for state navigation", () => {
    const onClick = vi.fn()
    const { rerender } = render(<PhoneNavBar title="Orders" back={{ label: "Home", render: <a href="/home" data-router="" /> }} />)
    expect(screen.getByRole("link", { name: "Back to Home" }).hasAttribute("data-router")).toBe(true)
    rerender(<PhoneNavBar title="Orders" back={{ label: "Home", onClick }} />)
    screen.getByRole("button", { name: "Back to Home" }).click()
    expect(onClick).toHaveBeenCalledOnce()
  })

  it("puts actions in the bar on phones and leaves them in place on wider screens", () => {
    const { container } = render(
      <div>
        <PhoneNavBar title="Orders" />
        <section>
          <PhoneNavBar.Actions><button type="button">New</button></PhoneNavBar.Actions>
        </section>
      </div>
    )
    expect(within(barOf(container)).getByRole("button", { name: "New" })).toBeTruthy()
    resize(false)
    expect(within(container.querySelector("section")!).getByRole("button", { name: "New" })).toBeTruthy()
    expect(within(barOf(container)).queryByRole("button")).toBeNull()
  })

  it("keeps each screen's actions in its own bar, and shared actions in the visible one", async () => {
    const Screens = ({ record, covered = record }: { record: boolean; covered?: boolean }) => (
      <div>
        <div data-testid="list" inert={covered}>
          <PhoneNavBar title="Orders" />
          <PhoneNavBar.Actions><button type="button">New</button></PhoneNavBar.Actions>
        </div>
        {record ? (
          <div data-testid="record">
            <PhoneNavBar title="Order 7" />
            <PhoneNavBar.Actions><button type="button">Edit</button></PhoneNavBar.Actions>
          </div>
        ) : null}
        <PhoneNavBar.Actions><button type="button">Help</button></PhoneNavBar.Actions>
      </div>
    )
    const inBar = (id: string) => [...barOf(screen.getByTestId(id)).querySelectorAll("button")].map((button) => button.textContent)
    const { rerender } = render(<Screens record={false} />)
    expect(inBar("list")).toEqual(["New", "Help"])
    rerender(<Screens record />)
    expect(inBar("list")).toEqual(["New"])
    expect(inBar("record")).toEqual(["Edit", "Help"])
    // The record is still mounted but hidden: the visible bar is the list's again.
    await act(async () => screen.getByTestId("record").setAttribute("hidden", ""))
    await act(async () => screen.getByTestId("list").removeAttribute("inert"))
    expect(inBar("list")).toEqual(["New", "Help"])
    rerender(<Screens record={false} />)
    expect(inBar("list")).toEqual(["New", "Help"])
  })

  it("renders its actions on the server, in place", () => {
    expect(renderToString(<><PhoneNavBar title="Orders" /><PhoneNavBar.Actions><button type="button">New</button></PhoneNavBar.Actions></>)).toContain("New")
  })
})

describe("BottomActions", () => {
  it("uses floating chrome only while the actions float", () => {
    render(<BottomActions primary={<Button>Start</Button>} />)
    const group = screen.getByRole("group", { name: "Screen actions" })
    expect(group).toHaveAttribute("data-floating")
    resize(false)
    expect(group).not.toHaveAttribute("data-floating")
  })

  it("shows the primary button's reason, and reads it once", () => {
    render(<BottomActions primary={<Button disabledReason="Choose a driver first">Start</Button>} />)
    const group = screen.getByRole("group", { name: "Screen actions" })
    expect(within(group).getByText("Choose a driver first").getAttribute("aria-hidden")).toBe("true")
    expect(screen.getByRole("button", { name: "Start" }).getAttribute("aria-description")).toBe("Choose a driver first")
  })

  it("reads a reason passed on its own, and leaves it out for null", () => {
    const { rerender } = render(<BottomActions primary={<Button disabled>Start</Button>} reason="Offline" />)
    expect(screen.getByText("Offline").hasAttribute("aria-hidden")).toBe(false)
    rerender(<BottomActions primary={<Button disabledReason="Busy">Start</Button>} reason={null} />)
    expect(screen.queryByText("Busy")).toBeNull()
  })

  it("hides the frame's tab bar while it replaces it, on phones only", () => {
    const Frame = ({ mode }: { mode?: "above" | "replace" }) => (
      <AppFrame topBar={null} tabBar={<TabBar.Root aria-label="Main"><TabBar.Item icon={null} label="Home" /></TabBar.Root>}>
        {mode ? <BottomActions tabBar={mode} primary={<Button>Start</Button>} /> : null}
      </AppFrame>
    )
    const { container, rerender } = render(<Frame mode="replace" />)
    const replaced = () => container.querySelector(".fa-frame")!.hasAttribute("data-tabbar-replaced")
    expect(replaced()).toBe(true)
    resize(false)
    expect(replaced()).toBe(false)
    resize(true)
    rerender(<Frame mode="above" />)
    expect(replaced()).toBe(false)
    rerender(<Frame mode="replace" />)
    rerender(<Frame />)
    expect(replaced()).toBe(false)
  })
})
