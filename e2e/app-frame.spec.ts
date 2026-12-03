import { expect, test, type Locator, type Page } from "@playwright/test"

/*
 * AppFrame: a full-width TopBar above a flush, resizable, remembered Sidebar; on phones the
 * sidebar is a sheet from the bar's trigger and the TabBar floats over the workspace, which
 * keeps its last content clear of it.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion: "reduced", mode: "light" })))
})

async function open(page: Page) {
  await page.goto("/components/app-frame")
  const frame = page.getByTestId("app-frame").first()
  await expect(frame.locator(".fa-frame .fa-shell-topbar")).toBeAttached({ timeout: 30_000 })
  await frame.scrollIntoViewIfNeeded()
  return frame
}

const box = async (locator: Locator) => (await locator.boundingBox())!

test("the sidebar docks flush under the full-width top bar, drawing only its inner edge", async ({ page }) => {
  const frame = await open(page)
  const top = await box(frame.locator(".fa-frame-top"))
  const frameBox = await box(frame.locator(".fa-frame"))
  const pane = frame.locator(".fa-sidebar-pane")
  const paneBox = await box(pane)
  expect(Math.abs(top.width - frameBox.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(paneBox.y - (top.y + top.height))).toBeLessThanOrEqual(1)
  expect(Math.abs(paneBox.x - frameBox.x)).toBeLessThanOrEqual(1)
  expect(Math.abs(paneBox.y + paneBox.height - (frameBox.y + frameBox.height))).toBeLessThanOrEqual(1)
  const edges = await pane.evaluate((element) => {
    const style = getComputedStyle(element)
    const before = getComputedStyle(element, "::before")
    const clear = (colour: string) => colour === "rgba(0, 0, 0, 0)" || colour === "transparent"
    return {
      outer: [style.borderTopColor, style.borderBottomColor, style.borderLeftColor, before.borderTopColor, before.borderLeftColor].every(clear),
      inner: !clear(style.borderRightColor),
      shadow: style.boxShadow,
    }
  })
  expect(edges.outer).toBe(true)
  expect(edges.inner).toBe(true)
  expect(edges.shadow).toBe("none")
  // The phone tab bar is hidden at desktop widths.
  await expect(frame.locator(".fa-frame-tabbar")).toBeHidden()
})

test("the top bar's trigger collapses the sidebar, and the frame remembers it and the width", async ({ page }) => {
  const frame = await open(page)
  const sidebar = frame.locator(".fa-sidebar")
  const trigger = frame.locator(".fa-frame-top").getByRole("button", { name: "Toggle sidebar" })
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  // Resize with the rail's keys, then collapse from the bar.
  const rail = frame.getByRole("separator", { name: "Resize sidebar" })
  const before = (await box(frame.locator(".fa-sidebar-pane"))).width
  await rail.focus()
  await page.keyboard.press("ArrowRight")
  await expect.poll(async () => (await box(frame.locator(".fa-sidebar-pane"))).width).toBeGreaterThan(before + 4)
  const resized = (await box(frame.locator(".fa-sidebar-pane"))).width
  await trigger.click()
  await expect(sidebar).toHaveAttribute("data-state", "collapsed")
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await page.reload()
  const again = page.getByTestId("app-frame").first()
  await expect(again.locator(".fa-sidebar")).toHaveAttribute("data-state", "collapsed", { timeout: 30_000 })
  await again.scrollIntoViewIfNeeded()
  await again.locator(".fa-frame-top").getByRole("button", { name: "Toggle sidebar" }).click()
  await expect(again.locator(".fa-sidebar")).toHaveAttribute("data-state", "expanded")
  await expect.poll(async () => Math.round((await box(again.locator(".fa-sidebar-pane"))).width)).toBe(Math.round(resized))
})

test("on a phone the tab bar floats clear of the workspace's content and the scope stays in the bar @responsive", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "phone layout only")
  const frame = await open(page)
  const tabBar = frame.locator(".fa-frame-tabbar .fa-tabbar")
  await expect(tabBar).toBeVisible()
  // The bar keeps the scope; the section tabs give way to the tab bar.
  await expect(frame.locator(".fa-shell-topbar-scope .fa-context-switcher")).toBeVisible()
  await expect(frame.locator(".fa-shell-topbar-nav .fa-tabs")).toBeHidden()
  // Scrolled to the end, the last row sits above the tab bar.
  const work = frame.locator(".fa-sidebar-inset")
  await work.evaluate((element) => element.scrollTo({ top: element.scrollHeight }))
  const last = await box(frame.getByTestId("app-frame-rows").locator("li").last())
  const pill = await box(tabBar)
  expect(last.y + last.height).toBeLessThanOrEqual(pill.y + 1)
  // The bar's trigger opens the sidebar as a sheet.
  await frame.locator(".fa-frame-top").getByRole("button", { name: "Toggle sidebar" }).click()
  await expect(page.getByRole("dialog", { name: /Schedule navigation/ })).toBeVisible()
})
