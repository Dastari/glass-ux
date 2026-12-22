import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

/* The phone tab bar beside a round control (#79, #80), More's groups (#81) and FloatingSearch (#82). */

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

const open = async (page: Page, path: string, testId: string) => {
  await page.goto(path)
  const frame = page.getByTestId(testId).first()
  await expect(frame).toBeVisible({ timeout: 30_000 })
  await frame.scrollIntoViewIfNeeded()
  return frame
}
const box = async (locator: Locator) => (await locator.boundingBox())!

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion: "reduced", mode: "light" })))
})

for (const width of [320, 360]) {
  for (const text of [100, 200]) {
    test(`four tabs stay beside a round control at ${width}px and ${text}% text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      const frame = await open(page, "/components/tab-bar", "tabbar-dock")
      await page.evaluate((text) => (document.documentElement.style.fontSize = `${text}%`), text)
      // A phone's own width less 16px each side, whatever the documentation page leaves.
      await frame.evaluate((element, width) => (element.style.cssText = `position:fixed;inset:auto auto 0 16px;z-index:99;padding:0;border:0;min-inline-size:0;max-inline-size:none;overflow:visible;inline-size:${width - 32}px`), width)
      const tabs = frame.locator(".fa-tabbar-entry:not([data-overflowed]) .fa-tabbar-item")
      await expect(tabs).toHaveCount(4)
      await expect(frame.getByRole("button", { name: "More", exact: true })).toHaveCount(0)
      await page.waitForTimeout(200)
      for (const tab of await tabs.all()) {
        const rect = await box(tab)
        expect(rect.width).toBeGreaterThanOrEqual(44)
        expect(rect.height).toBeGreaterThanOrEqual(44)
        const label = tab.locator(".fa-tabbar-label")
        expect(await label.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)
        expect(await label.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(10)
      }
      const pill = await box(frame.locator(".fa-tabbar"))
      const control = await box(frame.getByRole("button", { name: "New order" }))
      expect(Math.abs(control.height - pill.height)).toBeLessThanOrEqual(1)
      expect(Math.abs(control.width - control.height)).toBeLessThanOrEqual(1)
      expect(control.x).toBeGreaterThanOrEqual(pill.x + pill.width)
      expect(control.x + control.width).toBeLessThanOrEqual(width - 15)
      await frame.screenshot({ path: test.info().outputPath("dock.png") })
    })
  }
}

test("an override replaces or hides the bar, and the last row stays clear of it", async ({ page }) => {
  const frame = await open(page, "/components/tab-bar", "tabbar-override")
  const slot = frame.locator(".fa-frame-tabbar")
  const work = frame.locator(".fa-sidebar-inset")
  const last = frame.getByTestId("override-rows").locator("li").last()
  const clear = async (cover: Locator) => {
    await work.evaluate((element) => element.scrollTo({ top: element.scrollHeight }))
    await expect.poll(async () => { const row = await box(last); return row.y + row.height - (await box(cover)).y }).toBeLessThanOrEqual(1)
  }
  await clear(slot.locator(".fa-tabbar"))
  await work.evaluate((element) => element.scrollTo({ top: 0 }))
  await frame.getByRole("button", { name: "New order" }).click()
  const save = slot.getByRole("button", { name: "Save order" })
  await expect(save).toBeVisible()
  await expect(work).toBeFocused()
  await expect(slot.locator(".fa-tabbar")).toBeHidden()
  await clear(save)
  // Focus reaching the last field scrolls it clear of the action too.
  await work.evaluate((element) => element.scrollTo({ top: 0 }))
  await last.getByRole("button").focus()
  const field = await box(last.getByRole("button"))
  expect(field.y + field.height).toBeLessThanOrEqual((await box(save)).y + 1)
  await page.screenshot({ path: test.info().outputPath("override.png") })
  await save.click()
  await expect(slot.locator(".fa-tabbar")).toBeVisible()
  await work.evaluate((element) => element.scrollTo({ top: 0 }))
  const reserved = () => work.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingBlockEnd))
  expect(await reserved()).toBeGreaterThan(60)
  await frame.getByRole("button", { name: "Hidden", exact: true }).click()
  await expect(slot.locator(".fa-tabbar")).toBeHidden()
  expect(await reserved()).toBe(0)
})

test("More groups are named lists, and an empty one draws nothing", async ({ page }) => {
  const frame = await open(page, "/components/tab-bar", "tabbar-groups")
  await frame.getByRole("button", { name: "More", exact: true }).click()
  const sheet = page.getByRole("dialog", { name: "More" })
  await expect(sheet.getByRole("list", { name: "Office" }).getByRole("listitem")).toHaveCount(2)
  await sheet.getByText("Office", { exact: true }).click()
  await expect(sheet).toBeVisible()
  await page.screenshot({ path: test.info().outputPath("groups.png") })
  expect((await new AxeBuilder({ page }).include(".fa-tabbar-more-list").analyze()).violations.map((violation) => violation.id)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(sheet).toHaveCount(0)
  await frame.getByRole("button", { name: "Office access" }).click()
  await frame.getByRole("button", { name: "More", exact: true }).click()
  await expect(sheet.getByText("Orders", { exact: true })).toBeVisible()
  await expect(sheet.getByText("Office", { exact: true })).toBeHidden()
})

for (const dir of ["ltr", "rtl"] as const) {
  test(`one tap opens the floating search across the bar (${dir})`, async ({ page }) => {
    const frame = await open(page, "/components/tab-bar", "tabbar-search")
    await frame.evaluate((element, dir) => { element.dir = dir }, dir)
    const dock = frame.locator(".fa-tabbar-dock")
    const field = frame.locator(".fa-floating-search-box")
    const input = frame.getByRole("searchbox")
    // Scrolling here condensed the bar, which scales the button and not its layout.
    const rest = await box(field)
    const height = await field.evaluate((element) => (element as HTMLElement).offsetHeight)
    const whole = await box(dock)
    expect(rest.width).toBeGreaterThanOrEqual(44)
    expect(Math.abs(rest.width - rest.height)).toBeLessThanOrEqual(1)
    expect(dir === "rtl" ? rest.x - whole.x : whole.x + whole.width - rest.x - rest.width).toBeLessThanOrEqual(4)
    await page.screenshot({ path: test.info().outputPath("rest.png") })
    await page.touchscreen.tap(rest.x + rest.width / 2, rest.y + rest.height / 2)
    await expect(input).toBeFocused()
    await expect(frame.locator(".fa-tabbar")).toBeHidden()
    const opened = await box(field)
    expect(opened.width).toBeCloseTo(whole.width, 0)
    expect(opened.height).toBeCloseTo(height, 0)
    expect(await input.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16)
    expect(await field.evaluate((element) => element.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0)
    await input.fill("tea")
    await page.screenshot({ path: test.info().outputPath("open.png") })
    expect((await new AxeBuilder({ page }).include("[data-testid=tabbar-search]").analyze()).violations.map((violation) => violation.id)).toEqual([])
    await input.blur()
    await expect(frame.locator(".fa-tabbar")).toBeHidden()
    await frame.getByRole("button", { name: "Clear" }).click()
    await expect(input).toBeFocused()
    await input.blur()
    await expect(frame.locator(".fa-tabbar")).toBeVisible()
  })
}

test("the external search runs the table's query from the floating field", async ({ page }) => {
  const frame = await open(page, "/components/data-table", "dt-external-search")
  await expect(frame.getByRole("searchbox")).toHaveCount(1)
  await frame.locator(".fa-floating-search").click()
  await frame.getByRole("searchbox").fill("zzqx")
  await expect(frame.getByRole("button", { name: "Clear search" })).toBeVisible()
  await frame.getByRole("button", { name: "Clear search" }).click()
  await expect(frame.getByRole("searchbox")).toHaveValue("")
  await expect(frame.getByRole("searchbox")).toBeFocused()
})
