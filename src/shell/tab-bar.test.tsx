// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { useState, type ReactNode } from "react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { FloatingSearch } from "../ui/input/index.js"
import { TooltipProvider } from "../ui/tooltip/index.js"
import { AppFrame } from "./app-frame.js"
import { TabBar } from "./tab-bar.js"
import { tabBarLabelSize, tabBarMin, tabBarOverflow } from "./tab-bar-fit.js"

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  cleanup()
})
afterAll(() => vi.unstubAllGlobals())

describe("tab widths (#79)", () => {
  it("asks for a touch target when the label is short, and never more than the capsule", () => {
    expect(tabBarMin({ target: 44, capsule: 64, label: 36, size: 11 })).toBe(44)
    expect(tabBarMin({ target: 44, capsule: 64, label: 200, size: 11 })).toBe(64)
    // At 200% the label is measured at 22px but may be drawn at 10px.
    expect(tabBarMin({ target: 44, capsule: 128, label: 72, size: 22 })).toBe(44)
  })

  it("shrinks labels only as far as they need, and not below 10px", () => {
    expect(tabBarLabelSize({ tab: 60, label: 36, size: 11 })).toBe(11)
    expect(tabBarLabelSize({ tab: 47, label: 72, size: 22 })).toBeCloseTo(13.7)
    expect(tabBarLabelSize({ tab: 47, label: 400, size: 22 })).toBe(10)
    expect(tabBarLabelSize({ tab: 47, label: 0, size: 0 })).toBe(0)
  })

  it("keeps four short tabs beside a 48px button on a 320px phone", () => {
    const entries = ["home", "orders", "scan", "people"].map((id) => ({ id, pinned: id === "home" }))
    const room = 320 - 32 - 10 - 48 - 18
    expect(tabBarOverflow({ room, gap: 2, tabMin: 44, maxItems: 5, fixed: 0, hasMore: false, entries })).toEqual([])
  })

  it("shows the full label under a resting finger only while labels are fitted", () => {
    vi.useFakeTimers()
    render(<TabBar.Root aria-label="Main"><TabBar.Item icon={<svg />} label="Orders" /></TabBar.Root>)
    const tab = screen.getByRole("button", { name: "Orders" })
    const press = () => {
      fireEvent.pointerDown(tab, { pointerType: "touch", clientX: 5, clientY: 5 })
      act(() => void vi.advanceTimersByTime(600))
    }
    press()
    expect(document.querySelector(".fa-tabbar-preview")).toBeNull()
    tab.closest("ul")!.setAttribute("data-fitted", "")
    press()
    expect(document.querySelector(".fa-tabbar-preview")).toHaveTextContent("Orders")
    fireEvent.pointerUp(tab)
    expect(document.querySelector(".fa-tabbar-preview")).toBeNull()
  })
})

describe("TabBar.Dock and Override (#80)", () => {
  function Frame({ children }: { children?: ReactNode }) {
    return (
      <AppFrame
        topBar={null}
        tabBar={
          <TabBar.Dock>
            <TabBar.Root aria-label="Main"><TabBar.Item icon={<svg />} label="Home" /></TabBar.Root>
            <TabBar.Accessory icon={<svg />} label="New order" />
          </TabBar.Dock>
        }
      >
        <div className="fa-sidebar-inset">{children}</div>
      </AppFrame>
    )
  }

  it("puts the accessory after the tabs", () => {
    render(<Frame />)
    const names = within(document.querySelector<HTMLElement>(".fa-frame-tabbar")!).getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent)
    expect(names).toEqual(["Home", "New order"])
  })

  it("replaces the bar, moves focus out of it, and restores it on unmount", () => {
    const view = render(<Frame />)
    const root = document.querySelector(".fa-frame")!
    screen.getByRole("button", { name: "Home" }).focus()
    view.rerender(<Frame><TabBar.Override><button>Save</button></TabBar.Override></Frame>)
    expect(document.activeElement).toHaveClass("fa-sidebar-inset")
    expect(screen.queryByRole("button", { name: "Home" })).toBeNull()
    const save = screen.getByRole("button", { name: "Save" })
    expect(save.closest(".fa-frame-tabbar")).not.toBeNull()
    expect(root).not.toHaveAttribute("data-tabbar-hidden")
    save.focus()
    view.rerender(<Frame />)
    expect(document.activeElement).toHaveClass("fa-sidebar-inset")
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument()
  })

  it("hides the bar and its space without children, and the newest override wins", () => {
    const view = render(<Frame><TabBar.Override /></Frame>)
    const root = document.querySelector(".fa-frame")!
    expect(root).toHaveAttribute("data-has-tabbar")
    expect(root).toHaveAttribute("data-tabbar-hidden")
    view.rerender(<Frame><TabBar.Override /><TabBar.Override>{"Save"}</TabBar.Override></Frame>)
    expect(root).not.toHaveAttribute("data-tabbar-hidden")
    expect(screen.getByText("Save")).toBeInTheDocument()
  })
})

describe("TabBar.MoreGroup (#81)", () => {
  it("names its list, ignores presses on the label, and closes on a row", async () => {
    render(
      <TooltipProvider>
        <TabBar.Root aria-label="Main">
          <TabBar.Item icon={<svg />} label="Home" />
          <TabBar.More>
            <TabBar.MoreGroup label="Office"><TabBar.MoreItem icon={<svg />} label="Reports" /></TabBar.MoreGroup>
          </TabBar.More>
        </TabBar.Root>
      </TooltipProvider>
    )
    const more = screen.getByRole("button", { name: "More" })
    fireEvent.click(more)
    const sheet = await screen.findByRole("dialog")
    const group = within(sheet).getByRole("list", { name: "Office" })
    expect(within(group).getAllByRole("listitem")).toHaveLength(1)
    fireEvent.click(within(sheet).getByText("Office"))
    expect(more).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(within(group).getByRole("button", { name: "Reports" }))
    expect(more).toHaveAttribute("aria-expanded", "false")
  })
})

describe("FloatingSearch (#82)", () => {
  const root = () => document.querySelector(".fa-floating-search")!

  it("opens on focus, stays open with a query, and rests when left empty", () => {
    const changes: boolean[] = []
    render(<FloatingSearch aria-label="Search orders" onExpandedChange={(open) => changes.push(open)} />)
    const input = screen.getByRole("searchbox", { name: "Search orders" })
    expect(root()).not.toHaveAttribute("data-expanded")
    act(() => input.focus())
    expect(root()).toHaveAttribute("data-expanded")
    fireEvent.change(input, { target: { value: "tea" } })
    act(() => input.blur())
    expect(root()).toHaveAttribute("data-expanded")
    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(input).toHaveValue("")
    expect(input).toHaveFocus()
    act(() => input.blur())
    expect(root()).not.toHaveAttribute("data-expanded")
    expect(changes).toEqual([true, false])
  })

  it("clears on Escape, then rests without losing focus, and opens again on typing", () => {
    const outer = vi.fn()
    function Host() {
      const [value, setValue] = useState("tea")
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- watches what the field lets through
      return <div onKeyDown={outer}><FloatingSearch aria-label="Search" value={value} onValueChange={setValue} /></div>
    }
    render(<Host />)
    const input = screen.getByRole("searchbox")
    act(() => input.focus())
    fireEvent.keyDown(input, { key: "Escape" })
    expect(input).toHaveValue("")
    expect(root()).toHaveAttribute("data-expanded")
    fireEvent.keyDown(input, { key: "Escape" })
    expect(root()).not.toHaveAttribute("data-expanded")
    expect(input).toHaveFocus()
    expect(outer).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: "Escape" })
    expect(outer).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(input, { key: "a" })
    expect(root()).toHaveAttribute("data-expanded")
  })

  it("rises above the keyboard and comes back down", () => {
    const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 })
    vi.stubGlobal("visualViewport", viewport)
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ bottom: 788 } as DOMRect)
    render(<FloatingSearch aria-label="Search" />)
    act(() => screen.getByRole("searchbox").focus())
    const lift = () => (root() as HTMLElement).style.getPropertyValue("--_lift")
    expect(lift()).toBe("0px")
    viewport.height = 460
    viewport.dispatchEvent(new Event("resize"))
    expect(lift()).toBe("336px")
    // iOS scrolls the visual viewport towards the field.
    viewport.offsetTop = 100
    viewport.dispatchEvent(new Event("scroll"))
    expect(lift()).toBe("236px")
    viewport.scale = 2
    viewport.dispatchEvent(new Event("resize"))
    expect(lift()).toBe("0px")
  })
})
