import { expect, test, type Locator, type Page } from "@playwright/test"

/*
 * TopBar nav: section tabs after the scope. No separator, the active underline on the bar's
 * bottom edge, the search folding to an icon before any tab moves into More, and the scope
 * kept in the bar on a phone.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion: "reduced", mode: "light" })))
})

async function bar(page: Page, width: "wide" | "medium" | "narrow") {
  const holder = page.getByTestId(`topbar-nav-${width}`).first()
  await expect(holder.locator(".fa-tabs[data-natural-width]")).toBeAttached({ timeout: 30_000 })
  await holder.scrollIntoViewIfNeeded()
  return holder.locator(".fa-shell-topbar")
}

const box = async (locator: Locator) => (await locator.boundingBox())!

async function expectUnderlineOnBottomEdge(topBar: Locator) {
  const indicator = topBar.locator(".fa-tabs-indicator")
  await expect(indicator).toBeVisible()
  const barBox = await box(topBar)
  const line = await box(indicator)
  expect(Math.abs(line.y + line.height - (barBox.y + barBox.height))).toBeLessThanOrEqual(1)
}

test("the tabs follow the scope with no separator and draw the underline on the bar's edge @responsive", async ({ page }) => {
  await page.goto("/components/top-bar")
  const topBar = await bar(page, "wide")
  await expect(topBar).toHaveAttribute("data-nav", "")
  await expect(topBar.locator(".fa-shell-topbar-sep")).toHaveCount(0)
  // The scope stays in the bar at every width, phones included.
  await expect(topBar.locator(".fa-shell-topbar-scope .fa-context-switcher")).toBeVisible()
  const scope = await box(topBar.locator(".fa-shell-topbar-scope"))
  const nav = await box(topBar.locator(".fa-shell-topbar-nav"))
  expect(nav.x).toBeGreaterThanOrEqual(scope.x + scope.width - 1)
  // The tabs fill the bar's height.
  const barBox = await box(topBar)
  expect(Math.abs(nav.height - barBox.height)).toBeLessThanOrEqual(1)
  await expectUnderlineOnBottomEdge(topBar)
  // Choosing a section moves the underline and keeps it on the edge (from More on a phone).
  const people = topBar.locator(".fa-tabs-list").getByRole("link", { name: "People" })
  if (await people.isVisible()) await people.click()
  else {
    await topBar.locator(".fa-tabs-bar > .fa-tabs-more").click()
    await page.getByRole("menuitem", { name: "People" }).click()
  }
  await expect(topBar.locator(".fa-tabs-list [aria-current='page']")).toHaveText("People")
  await expectUnderlineOnBottomEdge(topBar)
})

test("the search folds to an icon before any tab gives way", async ({ page }) => {
  await page.goto("/components/top-bar")
  const wide = await bar(page, "wide")
  await expect(wide).toHaveAttribute("data-search", "field")
  await expect(wide.locator(".fa-tabs-bar > .fa-tabs-more")).toHaveCount(0)

  // 44rem: the field and every tab do not both fit, so the search is the one that folds.
  const medium = await bar(page, "medium")
  await expect(medium).toHaveAttribute("data-search", "icon")
  await expect(medium.locator(".fa-tabs-list > .fa-tab")).toHaveCount(4)
  await expect(medium.locator(".fa-tabs-bar > .fa-tabs-more")).toHaveCount(0)

  // 24rem: with the search already an icon, tabs move into More; the scope stays.
  const narrow = await bar(page, "narrow")
  await expect(narrow).toHaveAttribute("data-search", "icon")
  await expect(narrow.locator(".fa-tabs-bar > .fa-tabs-more")).toBeVisible()
  await expect(narrow.locator(".fa-tabs-list [aria-current='page']")).toBeVisible()
  await expect(narrow.locator(".fa-shell-topbar-scope .fa-context-switcher")).toBeVisible()
  // Nothing in the bar overflows it.
  const barBox = await box(narrow)
  const account = await box(narrow.locator(".fa-shell-account"))
  expect(account.x + account.width).toBeLessThanOrEqual(barBox.x + barBox.width + 1)
})
