import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

/* Grouped lists (#94) and swipe actions (#95), with real touches: the browser's own gesture
   handling (touch-action, pointercancel) decides what reaches the rows. */

// The data-table page is the gallery's heaviest: a cold dev server can take most of a minute.
test.describe.configure({ timeout: 150_000 })
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

async function open(page: Page, route: string, appearance: Record<string, unknown> = {}) {
  await page.addInitScript(
    (value) => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify(value)),
    { mode: "light", motion: "reduced", ...appearance },
  )
  await page.goto(route)
}

/** One finger from the row's middle, by (dx, dy). */
async function swipe(page: Page, row: Locator, dx: number, dy = 0, from = 0.5) {
  await row.evaluate((element) => element.scrollIntoView({ block: "center" }))
  // The scroll's own events must not close the row the touch opens.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const box = (await row.boundingBox())!
  const x = box.x + box.width * from
  const y = box.y + box.height / 2
  const client = await page.context().newCDPSession(page)
  const send = (type: "touchStart" | "touchMove" | "touchEnd", step: number) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: x + dx * step, y: y + dy * step }] })
  await send("touchStart", 0)
  for (let step = 1; step <= 10; step++) await send("touchMove", step / 10)
  // Lift from rest: Chromium drops a tap made straight after a flick, on any page.
  if (dx) await page.waitForTimeout(150)
  await send("touchEnd", 1)
  await client.detach()
}

const rows = (page: Page) => page.getByTestId("swipe-rows").locator(".fa-list-row-slide")
const cards = (page: Page) => page.getByTestId("dt-swipe").locator(".fa-dt-card:not(.fa-dt-skel-card)")
const ready = async (page: Page, list: "rows" | "cards") => {
  const row = (list === "rows" ? rows(page) : cards(page)).first()
  await expect(row.getByRole("button", { name: /^Actions for/ })).toBeVisible({ timeout: 90_000 })
  // The swipe's code arrives with, or just after, the menu's.
  await page.waitForLoadState("networkidle")
}

for (const list of ["rows", "cards"] as const) {
  const route = list === "rows" ? "/components/list-row" : "/components/data-table"
  const all = list === "rows" ? rows : cards
  const danger = list === "rows" ? "Delete" : "Remove"

  test(`${list}: a swipe reveals menu actions, one row at a time, and never runs one`, async ({ page }) => {
    await open(page, route)
    await ready(page, list)
    const [first, second] = [all(page).nth(0), all(page).nth(1)]
    const count = await all(page).count()
    await swipe(page, first, -330, 0, 0.9)
    await expect(first).toHaveAttribute("data-swipe-row", "open")
    const tray = first.locator(".fa-swipe-tray")
    await expect(tray.getByRole("button")).toHaveText(["Archive", danger])
    // The buttons fill the row's height, are big enough, and nothing widened the page.
    const geometry = await tray.evaluate((element) => {
      const list = element.closest(".fa-list-group-items, .fa-dt-cards")!.getBoundingClientRect()
      const row = element.parentElement!.getBoundingClientRect()
      return {
        buttons: [...element.children].map((child) => child.getBoundingClientRect().toJSON() as DOMRect),
        list: { left: list.left, right: list.right },
        height: row.height,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    for (const button of geometry.buttons) {
      expect(button.width).toBeGreaterThanOrEqual(44)
      expect(button.height).toBeGreaterThanOrEqual(44)
      expect(button.right).toBeLessThanOrEqual(geometry.list.right + 1)
    }
    expect(Math.abs(geometry.buttons.at(-1)!.right - geometry.list.right)).toBeLessThanOrEqual(2)
    expect(geometry.overflow).toBeLessThanOrEqual(0)
    expect(await all(page).count()).toBe(count)

    await swipe(page, second, -200, 0, 0.8)
    await expect(second).toHaveAttribute("data-swipe-row", "open")
    await expect(first).not.toHaveAttribute("data-swipe-row")
    await expect(page.locator(".fa-swipe-tray")).toHaveCount(1)
    await page.keyboard.press("Escape")
    await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
    expect(await second.evaluate((element) => element.style.translate)).toBe("")
  })

  test(`${list}: a destructive action still confirms, and Archive runs`, async ({ page }) => {
    await open(page, route)
    await ready(page, list)
    const count = await all(page).count()
    await swipe(page, all(page).first(), -200, 0, 0.8)
    await page.locator(".fa-swipe-tray").getByRole("button", { name: danger }).tap()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Cancel" }).tap()
    await expect(dialog).toBeHidden()
    await expect(all(page)).toHaveCount(count)
    await swipe(page, all(page).first(), -200, 0, 0.8)
    await page.locator(".fa-swipe-tray").getByRole("button", { name: "Archive" }).tap()
    await expect(all(page)).toHaveCount(count - 1)
    await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
  })

  test(`${list}: vertical movement scrolls, and scrolling or a tap elsewhere closes`, async ({ page }) => {
    await open(page, route)
    await ready(page, list)
    const row = all(page).first()
    const scrolled = () => page.evaluate(() => {
      const found = [...document.querySelectorAll("[data-scroll-container]")].map((element) => element.scrollTop)
      return found.reduce((sum, top) => sum + top, window.scrollY)
    })
    await row.evaluate((element) => element.scrollIntoView({ block: "center" }))
    const before = await scrolled()
    await swipe(page, row, -30, -200)
    await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
    await expect.poll(scrolled).toBeGreaterThan(before)
    // Let the fling end: its scroll events would close the next row.
    let last = -1
    await expect.poll(async () => { const now = await scrolled(); const still = now === last; last = now; return still }, { intervals: [150] }).toBe(true)

    await swipe(page, row, -200, 0, 0.8)
    await expect(row).toHaveAttribute("data-swipe-row", "open")
    await swipe(page, all(page).nth(1), 0, -120)
    await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
  })

  test(`${list}: mirrors in RTL`, async ({ page }) => {
    await open(page, route)
    await ready(page, list)
    await page.evaluate(() => { document.documentElement.dir = "rtl"; document.documentElement.lang = "ar" })
    const row = all(page).first()
    await swipe(page, row, 200, 0, 0.2)
    await expect(row).toHaveAttribute("data-swipe-row", "open")
    const [tray, box] = await Promise.all([row.locator(".fa-swipe-tray").boundingBox(), row.boundingBox()])
    expect(tray!.x + tray!.width).toBeLessThanOrEqual(box!.x + 2)
    await expect(row.locator(".fa-swipe-tray").getByRole("button").first()).toHaveText("Archive")
  })

  test(`${list}: open and closed pass axe`, async ({ page }) => {
    await open(page, route)
    await ready(page, list)
    const demo = list === "rows" ? "[data-testid=swipe-rows]" : "[data-testid=dt-swipe]"
    const scan = async () => (await new AxeBuilder({ page }).include(demo).analyze()).violations.map((entry) => `${entry.id}: ${entry.nodes[0]?.html}`)
    expect(await scan()).toEqual([])
    for (const direction of [-200, 200]) {
      await swipe(page, all(page).first(), direction, 0, direction < 0 ? 0.8 : 0.2)
      await expect(page.locator(".fa-swipe-tray")).toBeVisible()
      expect(await scan()).toEqual([])
      await page.keyboard.press("Escape")
      await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
    }
  })
}

test("a swipe or a dismissing tap does not open the card", async ({ page }) => {
  await open(page, "/components/data-table")
  await ready(page, "cards")
  const card = cards(page).first()
  const opened = page.getByTestId("dt-swipe").locator("output")
  await swipe(page, card, -200, 0, 0.8)
  await expect(card).toHaveAttribute("data-swipe-row", "open")
  await card.locator(".fa-dt-card-title").tap()
  await expect(card).not.toHaveAttribute("data-swipe-row")
  await expect(opened).toHaveText("")
  await page.waitForTimeout(400)
  await card.locator(".fa-dt-card-title").tap()
  await expect(opened).toHaveText("Oak shelving")
})

test("an unavailable action says why and does nothing", async ({ page }) => {
  await open(page, "/components/data-table")
  await ready(page, "cards")
  const card = cards(page).first()
  const done = page.locator(".fa-swipe-tray").getByRole("button", { name: "Done" })
  await swipe(page, card, 200, 0, 0.2)
  await done.tap()
  await expect(card).toContainText("Done")
  await expect(page.locator(".fa-swipe-tray")).toHaveCount(0)
  await swipe(page, card, 200, 0, 0.2)
  await expect(done).toHaveAttribute("aria-disabled", "true")
  await expect(done).toHaveAttribute("aria-description", "Already done")
})

test("grouped rows are full width, tall enough, and ruled from their text", async ({ page }) => {
  await open(page, "/components/list-row")
  const group = page.getByRole("list", { name: "Documents" })
  await expect(group).toBeVisible({ timeout: 30_000 })
  const items = await group.locator(":scope > li").evaluateAll((elements) =>
    elements.map((item) => {
      const box = item.getBoundingClientRect()
      const row = item.querySelector(".fa-list-row")!
      const text = item.querySelector(".fa-list-row-text")!
      const rule = getComputedStyle(text, "::before")
      return {
        width: box.width,
        height: box.height,
        row: row.getBoundingClientRect().width,
        ruled: rule.content !== "none",
        // The used inset of the rule's static position, from the row's start.
        rule: Number.parseFloat(rule.left),
        text: text.getBoundingClientRect().left - row.getBoundingClientRect().left,
      }
    }),
  )
  expect(items.map((item) => item.ruled)).toEqual([false, true, true])
  for (const item of items) {
    expect(item.row).toBeCloseTo(item.width, 0)
    expect(item.height).toBeGreaterThanOrEqual(44)
  }
  // A long wrapped title takes more than one line.
  expect(items[1]!.height).toBeGreaterThan(items[0]!.height)
  expect((await new AxeBuilder({ page }).include("[data-testid=list-groups]").analyze()).violations.map((entry) => entry.id)).toEqual([])
})

for (const style of ["glass", "flat"] as const)
  test(`${style}: a dark group stands out from a black canvas`, async ({ page }, info) => {
    await open(page, "/components/list-row", { mode: "dark", style })
    const group = page.getByRole("list", { name: "Documents" })
    await expect(group).toBeVisible({ timeout: 30_000 })
    await page.addStyleTag({ content: "body, body * :not([data-testid=list-groups] *) { background: #000 !important }" })
    await group.scrollIntoViewIfNeeded()
    const box = (await group.boundingBox())!
    const shot = await page.screenshot({ clip: { x: box.x - 6, y: box.y + 20, width: 30, height: 2 }, scale: "css" })
    await info.attach("edge", { body: shot, contentType: "image/png" })
    const [outside, edge, inside] = await page.evaluate(async (source) => {
      const image = new Image()
      image.src = source
      await image.decode()
      const canvas = new OffscreenCanvas(image.width, image.height)
      const context = canvas.getContext("2d")!
      context.drawImage(image, 0, 0)
      const level = (x: number) => Math.max(...context.getImageData(x, 0, 1, 1).data.slice(0, 3))
      return [level(1), Math.max(level(5), level(6), level(7)), level(20)]
    }, `data:image/png;base64,${shot.toString("base64")}`)
    expect(inside! - outside!, `outside ${outside}, edge ${edge}, inside ${inside}`).toBeGreaterThanOrEqual(12)
    expect(edge! - outside!).toBeGreaterThanOrEqual(24)
  })
