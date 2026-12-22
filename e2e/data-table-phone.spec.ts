import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

/* A phone's list: plain rows, filters by name, touch targets that do not overlap, one count. */

async function open(page: Page, width = 390) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto("/components/data-table");
  const frame = page.getByTestId("dt-plain");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.locator(".fa-dt-card").first()).toBeVisible();
  return frame;
}
const toggle = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const rect = (locator: Locator) => locator.evaluate((node) => {
  const { x, y, width, height, right, bottom } = node.getBoundingClientRect();
  return { x, y, width, height, right, bottom };
});

/** Every point of the target-sized square around a button belongs to it. Touch hit testing works in
    whole pixels, so the points stand one pixel inside its edges. */
function ownTarget(button: Locator) {
  return button.evaluate((node) => {
    const target = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 2.75;
    const box = node.getBoundingClientRect();
    const reach = target / 2 - 1;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const misses = [];
    for (const [dx, dy] of [[-reach, 0], [reach, 0], [0, -reach], [0, reach], [0, 0]] as const) {
      const hit = document.elementFromPoint(x + dx, y + dy);
      if (!hit || !node.contains(hit)) misses.push(`${dx},${dy}: ${hit?.className}`);
    }
    return misses;
  });
}

test("plain rows stand edge to edge with separators from the text @responsive", async ({ page }) => {
  const frame = await open(page);
  const cards = frame.locator(".fa-dt-card");
  const first = await rect(cards.nth(0));
  const second = await rect(cards.nth(1));
  expect(second.y).toBeCloseTo(first.bottom, 0);
  // The first name wraps; the second takes one line.
  expect(first.height).toBeGreaterThan(second.height);
  expect(second.height).toBeGreaterThanOrEqual(44);
  expect(second.height).toBeLessThanOrEqual(68);
  const lines = () => cards.evaluateAll((nodes) => nodes.map((node) =>
    getComputedStyle(node.querySelector(".fa-dt-plain-main")!, "::before").content !== "none"));
  const before = await lines();
  expect(before[0]).toBe(false);
  expect(before.slice(1).every(Boolean)).toBe(true);
  // The separator's box starts where the title does.
  const main = await rect(cards.nth(1).locator(".fa-dt-plain-main"));
  const title = await rect(cards.nth(1).locator(".fa-dt-card-title"));
  expect(main.x).toBeCloseTo(title.x, 0);
  await cards.nth(1).getByRole("checkbox").click();
  const after = await lines();
  expect(after.slice(0, 4)).toEqual([false, false, false, true]);
});

test("placeholders take a loaded row's height", async ({ page }) => {
  const frame = await open(page);
  // A name of one line, as a placeholder has.
  const loaded = await rect(frame.locator(".fa-dt-card", { hasText: "Southern depot" }));
  await toggle(page, "Loading sites");
  const placeholder = frame.locator(".fa-dt-skel-card").first();
  await expect(placeholder).toBeVisible();
  const waiting = await rect(placeholder);
  expect(waiting.height).toBeCloseTo(loaded.height, 0);
  const scroller = frame.locator(".fa-dt-scroll");
  const [filled, last] = [await rect(scroller), await rect(frame.locator(".fa-dt-skel-card").last())];
  expect(last.bottom).toBeGreaterThanOrEqual(filled.bottom - 1);
});

test("long names wrap at a large text size", async ({ page }) => {
  const frame = await open(page, 320);
  await page.evaluate(() => { document.documentElement.style.fontSize = "28px"; });
  const title = frame.locator(".fa-dt-card-title", { hasText: "Northern distribution centre" });
  await expect.poll(() => title.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  expect(await title.evaluate((node) => node.getBoundingClientRect().height / 28)).toBeGreaterThan(2);
  expect(await frame.locator(".fa-dt-scroll").evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test("plain rows expand, open panels and take the host's content", async ({ page }) => {
  const frame = await open(page);
  const card = frame.locator(".fa-dt-card").first();
  await card.getByRole("button", { name: /more fields/ }).click();
  await expect(card.locator(".fa-dt-card-details")).toBeVisible();
  await toggle(page, "Site panels");
  await card.getByRole("button", { name: /^Expand / }).click();
  await expect(frame.locator(".fa-dt-panel-row")).toBeVisible();
  await toggle(page, "Own row design");
  await expect(card.locator(".fa-dt-card-slot")).toHaveCSS("overflow", "visible");
});

test("a plain row reorders with the keyboard", async ({ page }) => {
  const frame = await open(page);
  await frame.getByRole("button", { name: /^Remove filter: Site/ }).click();
  await toggle(page, "Reorder sites");
  const names = frame.locator(".fa-dt-card-title");
  await expect(names.first()).toHaveText("Northern distribution centre");
  await frame.locator(".fa-dt-grip-button").first().press("Alt+ArrowDown");
  await expect(names.nth(1)).toHaveText("Northern distribution centre");
});

for (const mode of ["compact", "standard"] as const) {
  test(`${mode}: a filter is named at 320px and removable by touch @responsive`, async ({ page }, info) => {
    const frame = await open(page, 320);
    if (mode === "standard") await toggle(page, "Compact toolbar");
    const list = frame.getByRole("list", { name: "Active filters" });
    const chip = list.locator("[data-chip] .fa-dt-filter-chip-label").first();
    await expect(chip).toHaveText('Site contains "H"');
    await expect(chip).toBeInViewport();
    expect(await chip.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    // A second filter: the chips wrap or share the line, each with its own target.
    await frame.locator(".fa-dt-filters-button").click();
    if (mode === "compact") await page.getByRole("menuitem", { name: /^Filters/ }).click();
    await page.getByRole("menuitemcheckbox", { name: "50 devices or more" }).click();
    await page.keyboard.press("Escape");
    if (mode === "compact") await page.keyboard.press("Escape");
    const removes = list.getByRole("button", { name: /^Remove filter/ });
    await expect(removes).toHaveCount(2);
    if (info.project.name === "phone") {
      for (const index of [0, 1]) expect(await ownTarget(removes.nth(index))).toEqual([]);
    }
    await removes.first().click();
    await expect(frame.getByRole("button", { name: "Remove filter: 50 devices or more" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(frame.locator(".fa-dt-filters-button")).toBeFocused();
    await expect(frame.locator("[data-chip]")).toHaveCount(0);
  });

  test(`${mode}: toolbar icons keep a finger's width apart and meet the edges @responsive`, async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "touch only");
    const frame = await open(page, 390);
    if (mode === "standard") await toggle(page, "Compact toolbar");
    const names = mode === "compact" ? ["Search sites", "Table options"] : ["Search sites", "Filters", "Sort, columns and density"];
    const buttons = names.map((name) => frame.getByRole("button", { name, exact: true }));
    const boxes = [];
    for (const button of buttons) {
      await expect(button).toHaveAttribute("data-variant", "ghost");
      expect(await ownTarget(button)).toEqual([]);
      boxes.push(await rect(button));
    }
    expect(boxes[1]!.x + boxes[1]!.width / 2 - (boxes[0]!.x + boxes[0]!.width / 2)).toBeGreaterThanOrEqual(43.9);
    const content = await rect(frame.locator(".fa-dt"));
    const glyph = await rect(buttons.at(-1)!.locator(".fa-icon"));
    expect(glyph.right).toBeCloseTo(content.right, 0);
    if (mode === "standard") expect((await rect(buttons[0]!.locator(".fa-icon"))).x).toBeCloseTo(content.x, 0);
  });
}

test("filters fold into a count past two lines, and unfold as they are removed", async ({ page }) => {
  const frame = await open(page, 320);
  await toggle(page, "Compact toolbar");
  const filterMenu = frame.getByRole("button", { name: "Filters", exact: true });
  await filterMenu.click();
  await page.getByRole("menuitemcheckbox", { name: "50 devices or more" }).click();
  await page.keyboard.press("Escape");
  await expect(frame.locator(".fa-dt-filter-line [data-chip]")).toHaveCount(2);
  await filterMenu.click();
  await page.getByRole("menuitem", { name: "Region", exact: true }).click();
  await page.getByRole("textbox", { name: "Region text" }).fill("t");
  await page.keyboard.press("Enter");
  await frame.getByRole("button", { name: "3 filters: show all" }).click();
  await page.getByRole("button", { name: 'Remove filter: Region contains "t"' }).click();
  await expect(frame.getByRole("button", { name: "Remove filter: 50 devices or more" })).toBeFocused();
  await expect(frame.locator(".fa-dt-filter-line [data-chip]")).toHaveCount(2);
});

test("compact cards count their rows once @responsive", async ({ page }) => {
  const frame = await open(page);
  const count = frame.getByText(/^\d+ sites$/);
  await expect(count).toHaveCount(1);
  await expect(frame.locator(".fa-dt-footer")).toBeHidden();
  await frame.getByRole("checkbox").first().click();
  await expect(frame.locator(".fa-dt-footer")).toBeVisible();
  await frame.getByRole("button", { name: "Clear selection" }).click();
  await toggle(page, "Pages of four");
  await expect(frame.locator(".fa-dt-pager")).toBeVisible();
});

test("the phone list passes axe", async ({ page }) => {
  await open(page);
  const result = await new AxeBuilder({ page }).include('[data-testid="dt-plain"]').analyze();
  expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.html}`)).toEqual([]);
});
