import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

/*
 * A phone screen's chrome: PhoneNavBar, BottomActions and PullRefresh. Widths, wrapping, sticky
 * placement, the keyboard and touch are what a unit test cannot see.
 */

test.use({ viewport: { width: 393, height: 852 }, hasTouch: true })

const box = async (locator: Locator) => (await locator.boundingBox())!

async function open(page: Page, route: string, id: string, { reduced = true, zoom = false, width = 0 } = {}) {
  await page.addInitScript((motion) => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion, mode: "light" })), reduced ? "reduced" : "full")
  await page.goto("./components/" + route)
  const frame = page.getByTestId(id).first()
  await expect(frame).toBeVisible({ timeout: 30_000 })
  if (zoom) await page.addStyleTag({ content: "html { font-size: 200% !important }" })
  // The frame alone, at the size of a phone.
  if (width) await frame.evaluate((node, w) => { node.style.cssText = `position:fixed;inset:0 auto auto 0;z-index:9999;inline-size:${w}px;min-inline-size:0;block-size:640px` }, width)
  else await frame.scrollIntoViewIfNeeded()
  return frame
}

const overlap = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) =>
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0.5

test.describe("PhoneNavBar", () => {
  test("condenses as the title leaves, without moving the content", async ({ page }) => {
    const frame = await open(page, "phone-nav-bar", "phone-nav", { width: 390 })
    const screen = frame.getByTestId("phone-nav-list")
    const bar = screen.locator(".fa-phone-nav")
    const compact = bar.locator(".fa-phone-nav-title")
    await expect(screen.getByRole("heading", { name: "Orders" })).toBeVisible()
    await expect(compact).toHaveCSS("opacity", "0")
    const before = await screen.evaluate((node) => ({ height: node.scrollHeight, row: (node.querySelector("li") as HTMLElement).offsetTop }))
    await expect(bar).not.toHaveAttribute("data-scrolled", "")
    // Partly under the bar: the scroll edge covers it, and the compact title still waits.
    await screen.evaluate((node) => node.scrollTo({ top: 16 }))
    await expect(bar).toHaveAttribute("data-scrolled", "")
    await expect(compact).toHaveCSS("opacity", "0")
    await screen.evaluate((node) => node.scrollTo({ top: 160 }))
    await expect(bar).toHaveAttribute("data-condensed", "")
    await expect(compact).toHaveCSS("opacity", "1")
    await expect(bar.locator(".fa-phone-nav-edge")).toHaveCSS("opacity", "1")
    expect(await screen.evaluate((node) => ({ height: node.scrollHeight, row: (node.querySelector("li") as HTMLElement).offsetTop }))).toEqual(before)
    // Pinned to the container's top edge, across its whole width.
    const [barBox, screenBox] = [await box(bar), await box(screen)]
    expect(Math.abs(barBox.y - screenBox.y)).toBeLessThanOrEqual(1)
    await screen.evaluate((node) => node.scrollTo({ top: 0 }))
    await expect(bar).not.toHaveAttribute("data-condensed", "")
  })

  test("a focused row stops below the bar", async ({ page }) => {
    const frame = await open(page, "phone-nav-bar", "phone-nav", { width: 390 })
    const screen = frame.getByTestId("phone-nav-list")
    await screen.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
    const row = screen.locator("li").first().getByRole("button")
    await row.focus()
    const bar = await box(screen.locator(".fa-phone-nav"))
    await expect.poll(async () => (await box(row)).y).toBeGreaterThanOrEqual(bar.y + bar.height - 1)
  })

  test("each screen's actions stay in its own bar", async ({ page }) => {
    const frame = await open(page, "phone-nav-bar", "phone-nav", { width: 390 })
    const list = frame.getByTestId("phone-nav-list")
    await expect(list.locator(".fa-phone-nav-end").getByRole("button")).toHaveCount(2)
    await list.getByRole("button", { name: /Harbour Café/ }).click()
    const record = frame.getByTestId("phone-nav-record")
    await expect(record.locator(".fa-phone-nav-end").getByRole("button", { name: "Order actions" })).toBeVisible()
    await expect(record.locator(".fa-phone-nav-end button")).toHaveCount(1)
    await expect(list.locator(".fa-phone-nav-end button")).toHaveCount(2)
    await record.getByRole("button", { name: "Back to Orders" }).click()
    await expect(record).toHaveCount(0)
  })

  for (const zoom of [false, true])
    test(`at 320px${zoom ? " and 200% text" : ""} the title wraps and nothing in the bar overlaps`, async ({ page }) => {
      const frame = await open(page, "phone-nav-bar", "phone-nav-long", { zoom, width: 320 })
      await frame.evaluate((node) => { node.style.blockSize = "400px" })
      const screen = frame.locator(".gallery-phone-screen")
      expect(await screen.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0)
      const title = screen.getByRole("heading").first()
      expect((await box(title)).height).toBeGreaterThan(60)
      const bar = await box(screen.locator(".fa-phone-nav"))
      expect(overlap(bar, await box(title))).toBe(false)
      await screen.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
      await expect(screen.locator(".fa-phone-nav")).toHaveAttribute("data-condensed", "")
      const parts = [await box(screen.getByRole("link", { name: "Back to Scheduled inspections" })), await box(screen.locator(".fa-phone-nav-title"))]
      for (const button of await screen.locator(".fa-phone-nav-end button").all()) parts.push(await box(button))
      expect(parts).toHaveLength(4)
      for (const [index, a] of parts.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(0)
        expect(a.x + a.width).toBeLessThanOrEqual(320.5)
        for (const b of parts.slice(index + 1)) expect(overlap(a, b)).toBe(false)
      }
    })
})

test.describe("BottomActions", () => {
  test("the last field and a focused field stop above the bar", async ({ page }) => {
    const frame = await open(page, "bottom-actions", "bottom-actions", { width: 390 })
    const screen = frame.locator(".gallery-phone-screen")
    const bar = screen.locator(".fa-bottom-actions")
    const end = async () => {
      const [a, b] = [await box(bar), await box(screen)]
      return b.y + b.height - (a.y + a.height)
    }
    const floating = await end()
    expect(floating).toBeGreaterThan(8)
    const field = screen.getByRole("textbox", { name: "Fuel" })
    await field.focus()
    await expect.poll(async () => (await box(field)).y + (await box(field)).height).toBeLessThanOrEqual((await box(bar)).y)
    await screen.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
    const last = await box(screen.getByRole("textbox", { name: "Dock" }))
    expect(last.y + last.height).toBeLessThanOrEqual((await box(bar)).y)
    expect(Math.abs((await end()) - floating)).toBeLessThanOrEqual(1)
  })

  test("the reason sits above the button and leaves without moving it", async ({ page }) => {
    const frame = await open(page, "bottom-actions", "bottom-actions", { width: 390 })
    const start = frame.getByRole("button", { name: "Start delivery" })
    await expect(frame.getByText("Enter a driver first")).toBeVisible()
    const before = await box(start)
    await frame.getByRole("textbox", { name: "Driver" }).fill("Avery")
    await expect(frame.getByText("Enter a driver first")).toBeHidden()
    expect(Math.abs((await box(start)).y - before.y)).toBeLessThanOrEqual(1)
  })

  test("rises above the on-screen keyboard and keeps the focused field in view", async ({ page }) => {
    await page.addInitScript(() => {
      const view = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, height: innerHeight })
      Object.defineProperty(window, "visualViewport", { value: view, configurable: true })
      Object.assign(window, { keyboard: (px: number) => { view.height = innerHeight - px; view.dispatchEvent(new Event("resize")) } })
    })
    const frame = await open(page, "bottom-actions", "bottom-actions", { width: 390 })
    const screen = frame.locator(".gallery-phone-screen")
    const bar = screen.locator(".fa-bottom-actions")
    const field = screen.getByRole("textbox", { name: "Straps" })
    await field.focus()
    const keyboard = (px: number) => page.evaluate((height) => (window as unknown as { keyboard: (px: number) => void }).keyboard(height), px)
    await keyboard(500)
    await expect.poll(async () => (await box(bar)).y + (await box(bar)).height).toBeLessThanOrEqual(352)
    await expect.poll(async () => (await box(field)).y + (await box(field)).height).toBeLessThanOrEqual((await box(bar)).y)
    // The end of the content still scrolls clear.
    await screen.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
    const last = await box(screen.getByRole("textbox", { name: "Dock" }))
    expect(last.y + last.height).toBeLessThanOrEqual((await box(bar)).y)
    await keyboard(0)
    await expect.poll(async () => (await box(bar)).y).toBeGreaterThan(500)
  })

  test("stays at the bottom of short content without making it scroll", async ({ page }) => {
    const frame = await open(page, "bottom-actions", "bottom-actions-short", { width: 390 })
    const screen = frame.locator(".gallery-phone-screen")
    await expect.poll(async () => {
      const [bar, area] = [await box(screen.locator(".fa-bottom-actions")), await box(screen)]
      return area.y + area.height - (bar.y + bar.height)
    }).toBeLessThanOrEqual(24)
    expect(await screen.evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(0)
  })

  for (const id of ["bottom-actions", "bottom-actions-short"])
    test(`${id}: labels are whole at 320px and 200% text`, async ({ page }) => {
      const frame = await open(page, "bottom-actions", id, { zoom: true, width: 320 })
      const bar = frame.locator(".fa-bottom-actions")
      for (const label of await bar.locator(".fa-btn-label").all())
        expect(await label.evaluate((node) => [node.scrollWidth - node.clientWidth, node.scrollHeight - node.clientHeight])).toEqual([0, 0])
      const area = await box(bar)
      for (const button of await bar.getByRole("button").all()) {
        const each = await box(button)
        expect(each.x).toBeGreaterThanOrEqual(area.x)
        expect(each.x + each.width).toBeLessThanOrEqual(area.x + area.width)
      }
    })

  test("sits above the tab bar, or takes its place", async ({ page }) => {
    const frame = await open(page, "bottom-actions", "bottom-actions-frame")
    const bar = frame.locator(".fa-bottom-actions")
    const tabs = frame.locator(".fa-frame-tabbar .fa-tabbar")
    await expect(tabs).toBeVisible()
    const [above, pill] = [await box(bar), await box(tabs)]
    expect(above.y + above.height).toBeLessThanOrEqual(pill.y)
    await frame.getByRole("button", { name: "Replace" }).or(frame.getByRole("radio", { name: "Replace" })).first().click()
    await expect(tabs).toBeHidden()
    const area = await box(frame.locator(".fa-frame"))
    await expect.poll(async () => area.y + area.height - (await box(bar)).y - (await box(bar)).height).toBeLessThanOrEqual(24)
  })

  test("is a plain row on a wide screen", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const frame = await open(page, "bottom-actions", "bottom-actions-frame")
    const bar = frame.locator(".fa-bottom-actions")
    await expect(bar).toHaveCSS("position", "static")
    await expect(bar).toHaveCSS("border-top-width", "0px")
    expect(await bar.evaluate((node) => [getComputedStyle(node).backgroundImage, getComputedStyle(node, "::before").display])).toEqual(["none", "none"])
  })
})

test.describe("PullRefresh", () => {
  /** A real one-finger drag, so the browser decides between scrolling and the pull. */
  async function drag(page: Page, target: Locator, distance: number, release = true) {
    const area = await box(target)
    const client = await page.context().newCDPSession(page)
    const point = (y: number) => [{ x: Math.round(area.x + area.width / 2), y: Math.round(area.y + 60 + y) }]
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(0) })
    for (let step = 1; step <= 10; step++) await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point((distance * step) / 10) })
    if (release) await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    return () => client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  }

  test("a pull from the top refreshes while the rows stay in place", async ({ page }) => {
    const frame = await open(page, "pull-refresh", "pull-refresh", { reduced: false, width: 390 })
    const list = frame.getByRole("region", { name: "Deliveries" })
    const row = list.locator("li").first()
    const before = await box(row)
    const release = await drag(page, list, 260, false)
    await expect(frame.locator(".fa-pull-refresh-indicator")).toHaveAttribute("data-ready", "")
    await expect(frame.locator(".fa-pull-refresh-puck")).toHaveCSS("opacity", "1")
    expect((await box(row)).y).toBe(before.y)
    await release()
    await expect(list).toHaveAttribute("aria-busy", "true")
    expect((await box(row)).y).toBe(before.y)
    await expect(list.getByText("Refreshes: 1")).toBeVisible()
    await expect(list).not.toHaveAttribute("aria-busy", "true")
  })

  test("a drag that starts lower down only scrolls", async ({ page }) => {
    const frame = await open(page, "pull-refresh", "pull-refresh", { reduced: false, width: 390 })
    await frame.evaluate((node) => { node.style.blockSize = "360px" })
    const list = frame.getByRole("region", { name: "Deliveries" })
    await list.evaluate((node) => node.scrollTo({ top: 40 }))
    await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBe(40)
    await drag(page, list, 300)
    await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeLessThan(40)
    await page.waitForTimeout(1500) // Longer than the demo's load.
    await expect(list.getByText("Refreshes: 0")).toBeAttached()
  })

  test("with reduced motion a line shows progress instead", async ({ page }) => {
    const frame = await open(page, "pull-refresh", "pull-refresh", { width: 390 })
    const list = frame.getByRole("region", { name: "Deliveries" })
    const release = await drag(page, list, 60, false)
    await expect(frame.locator(".fa-pull-refresh-puck")).toBeHidden()
    await expect(frame.locator(".fa-pull-refresh-line")).toHaveCSS("opacity", "1")
    const [line, area] = [await box(frame.locator(".fa-pull-refresh-line")), await box(frame)]
    expect(line.width).toBeLessThan(area.width * 0.9)
    await release()
    await expect(frame.locator(".fa-pull-refresh-line")).toHaveCSS("opacity", "0")
  })

  test("the button refreshes, and a failure stays until it is tried again", async ({ page }) => {
    const frame = await open(page, "pull-refresh", "pull-refresh")
    await page.getByRole("switch", { name: "Fail the next refresh" }).first().click()
    const command = page.getByRole("button", { name: "Refresh list" }).first()
    await command.click()
    await expect(frame.getByText("Couldn’t refresh")).toBeVisible()
    await expect(command).toBeFocused()
    await page.getByRole("switch", { name: "Fail the next refresh" }).first().click()
    await frame.getByRole("button", { name: "Try again" }).click()
    await expect(frame.getByText("Refreshes: 1")).toBeVisible()
    await expect(frame.getByText("Couldn’t refresh")).toBeHidden()
  })

  test("DataTable pulls below its header and offers Refresh in its menu", async ({ page }) => {
    const frame = await open(page, "data-table", "pull-refresh-table", { width: 700, reduced: false })
    await page.setViewportSize({ width: 800, height: 852 })
    const rows = frame.locator(".fa-dt-scroll")
    await expect(rows.getByText("Harbour Café")).toBeVisible()
    await drag(page, rows, 280)
    const grid = frame.getByRole("grid")
    await expect(grid).toHaveAttribute("aria-busy", "true")
    const [puck, area] = [await box(frame.locator(".fa-pull-refresh-puck")), await box(rows)]
    expect(puck.y).toBeGreaterThanOrEqual(area.y - 1)
    await expect(grid).not.toHaveAttribute("aria-busy", "true")
    await frame.evaluate((node) => { node.style.cssText = "" })
    await frame.getByRole("button", { name: "Columns and density" }).click()
    await page.getByRole("menuitem", { name: "Refresh" }).click()
    await expect(grid).toHaveAttribute("aria-busy", "true")
  })
})

for (const route of ["phone-nav-bar", "bottom-actions", "pull-refresh"])
  test(`${route} has no accessibility violations`, async ({ page }) => {
    await open(page, route, { "phone-nav-bar": "phone-nav", "bottom-actions": "bottom-actions", "pull-refresh": "pull-refresh" }[route]!)
    const results = await new AxeBuilder({ page }).include(".gallery-page").analyze()
    expect(results.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([])
  })
