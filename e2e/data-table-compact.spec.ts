import { expect, test } from "@playwright/test"

test("compact tools stay aligned in an embedded table and in cards @responsive", async ({ page }, info) => {
  await page.goto("./components/data-table")
  const frame = page.getByTestId("dtf-compact")
  await frame.scrollIntoViewIfNeeded()
  await frame.evaluate(node => { node.style.width = "304px" })
  const table = frame.locator(".fa-dt")
  await expect(table).toHaveAttribute("data-mode", "table")
  await expect(frame.locator(".fa-dt-toolbar, .fa-dt-head .fa-dt-more")).toHaveCount(0)
  const search = frame.getByRole("button", { name: "Search devices" })
  const options = frame.getByRole("button", { name: "Table options" })
  const field = frame.locator(".fa-dt-search-field input")
  const first = frame.locator(".fa-dt-rows .fa-dt-row").first()
  await expect(first).toBeVisible()
  const before = await first.boundingBox()
  for (const width of [304, 260]) {
    await frame.evaluate((node, width) => { node.style.width = width + "px" }, width)
    await expect(table).toHaveAttribute("data-mode", width === 304 ? "table" : "cards")
    const a = (await search.boundingBox())!
    const b = (await options.boundingBox())!
    const host = (await frame.boundingBox())!
    // Cards on touch align the glyph, not its box, with the content's edge (#88).
    const overhang = (await options.getAttribute("data-variant")) === "ghost" && width === 260 && info.project.name === "phone"
    const edge = overhang ? (await options.locator(".fa-icon").boundingBox())! : b
    expect(edge.x + edge.width).toBeLessThanOrEqual(host.x + host.width)
    expect(a.height).toBe(b.height)
    expect(a.y).toBe(b.y)
    expect(a.x + a.width).toBeLessThanOrEqual(b.x)
    await search.click()
    await expect(field).toBeFocused()
    await expect(field).toBeInViewport()
    if (width === 304) expect((await first.boundingBox())!.y).toBe(before!.y)
    await field.fill("orb")
    await field.press("Enter")
    await field.press("Escape")
    await expect(field).toHaveValue("")
    await field.press("Escape")
    await expect(search).toBeFocused()
    await options.click()
    await expect(page.getByRole("menuitem", { name: "Export", exact: true })).toBeVisible()
    await page.getByRole("menuitem", { name: "Filters", exact: true }).click()
    await page.getByRole("menuitem", { name: "Device", exact: true }).click()
    await expect(page.locator(".fa-dt-filter-popover")).toBeVisible()
    if (width === 304) {
      const input = page.getByRole("textbox", { name: "Device text" })
      await input.fill("orb")
      await input.press("Enter")
      await expect(options).toHaveAttribute("data-filter-count", "1")
      await options.click()
      await page.getByRole("menuitem", { name: /^Filters/ }).click()
      await page.getByRole("menuitem", { name: "Clear filters" }).click()
      await expect(options).not.toHaveAttribute("data-filter-count")
    } else {
      await page.keyboard.press("Escape")
    }
    await expect(options).toBeFocused()
  }
})

test("portrait and status fit a two-line table cell across densities", async ({ page }) => {
  await page.goto("./components/data-table")
  const frame = page.getByTestId("dtf-compact")
  await frame.scrollIntoViewIfNeeded()
  const portrait = frame.locator(".fa-dt-cell .fa-entity-portrait").first()
  await expect(portrait).toBeVisible()
  for (const density of ["Comfortable", "Compact"]) {
    await frame.getByRole("button", { name: "Table options" }).click()
    await page.getByRole("menuitemradio", { name: density, exact: true }).click()
    await page.keyboard.press("Escape")
    await expect(frame.locator(".fa-dt")).toHaveAttribute("data-density", density.toLowerCase())
    const clearance = await portrait.evaluate(node => {
      const cell = node.closest(".fa-dt-cell")!
      const rect = cell.getBoundingClientRect()
      const dot = cell.querySelector(".fa-entity-dot")!.getBoundingClientRect()
      const face = node.getBoundingClientRect()
      return Math.min(face.top - rect.top, rect.bottom - face.bottom, rect.bottom - dot.bottom)
    })
    expect(clearance).toBeGreaterThanOrEqual(2)
  }
})
