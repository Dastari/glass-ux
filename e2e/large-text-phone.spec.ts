import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * Phones and 200% text (issues #90-#93):
 *   toasts     start under the shell's top bar, count the safe area once, and keep words whole
 *   entities   names wrap; the state and the ⋯ stay on the first line at their size
 *   segmented  a block whose labels do not fit stacks; the pill follows
 *   tabs       the active tab's icon goes before its label is cut
 *   field      a message wraps instead of losing its end, and stays the control's description
 */

const phone = { width: 360, height: 780 };

async function open(page: Page, path: string, { width = 360, scale = 2 } = {}) {
  await page.setViewportSize({ ...phone, width });
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ mode: "light", palette: "graphite", motion: "reduced" })),
  );
  await page.goto(path);
  await page.addStyleTag({ content: `:root { font-size: ${scale * 100}% !important; }` });
}

async function show(locator: Locator) {
  await expect(locator).toBeVisible({ timeout: 30_000 });
  await locator.scrollIntoViewIfNeeded();
  return locator;
}

/** The words of an element that are split over two lines, and whether any text is cut. */
const reading = (locator: Locator) =>
  locator.evaluate((element) => {
    const split: string[] = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        if (new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size > 1) split.push(match[0]);
      }
    }
    return { split, cut: element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1 };
  });

const box = async (locator: Locator) => (await locator.boundingBox())!;

test("a phone toast clears the header and counts the safe area once @responsive", async ({ page }) => {
  await open(page, "/components/toaster", { width: 390, scale: 1 });
  await (await show(page.getByRole("button", { name: "Show success toast" }).first())).click();
  const toast = page.locator(".fa-toast-viewport .fa-toast").first();
  await expect(toast).toBeVisible();
  const viewport = page.locator(".fa-toast-viewport");
  await expect(viewport).toHaveAttribute("data-position", "top");
  // The shell's bar is 64px: its controls end above the toast.
  await expect.poll(async () => Math.round((await box(toast)).y)).toBe(72);
  await page.evaluate(() => document.documentElement.style.setProperty("--safe-top", "40px"));
  await expect.poll(async () => Math.round((await box(viewport)).y)).toBe(112);
  await page.evaluate(() => document.documentElement.style.setProperty("--toast-offset-top", "100px"));
  await expect.poll(async () => Math.round((await box(viewport)).y)).toBe(140);
});

for (const [path, bar] of [["/components/app-shell", ".fa-shell-slot-top"], ["/components/app-frame", ".fa-frame-top"]] as const) {
  test(`the toast offset is at least the bar's height on ${path} @responsive`, async ({ page }) => {
    await open(page, path, { width: 390, scale: 1 });
    const top = await show(page.locator(bar).first());
    const offset = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "position:fixed;height:var(--toast-offset-top)";
      document.body.append(probe);
      const height = probe.getBoundingClientRect().height;
      probe.remove();
      return height;
    });
    expect(offset).toBeGreaterThan((await box(top)).height);
  });
}

test("a two-word toast keeps its words whole at 320px and 200% text @responsive", async ({ page }) => {
  await open(page, "/components/toast-preview", { width: 320 });
  // A host's own copy of the live layout, at the width the viewport gives it.
  const preview = await show(page.getByTestId("toast-narrow").locator(".fa-toast"));
  expect(await reading(preview.locator(".fa-toast-title"))).toEqual({ split: [], cut: false });
  await expect(preview.locator(".fa-toast-icon")).toBeVisible();
  const [close, action, frame] = await Promise.all([box(preview.locator(".fa-toast-close")), box(preview.locator(".fa-toast-action")), box(preview)]);
  for (const control of [close, action]) {
    expect(control.x).toBeGreaterThanOrEqual(frame.x);
    expect(control.x + control.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
  }
});

test("entity names wrap with the state and the menu on the first line @responsive", async ({ page }) => {
  await open(page, "/components/entity-identity");
  const demo = await show(page.getByTestId("entity-wrap"));
  for (const tier of ["header", "compact", "row"]) {
    const entity = demo.locator(`.fa-entity[data-tier="${tier}"]`).first();
    const name = entity.locator(tier === "row" ? ".fa-entity-title" : ".fa-entity-name").first();
    expect((await reading(name)).cut, tier).toBe(false);
    const [text, menu, line] = await Promise.all([box(name), box(entity.locator(".fa-entity-actions button").first()), name.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight))]);
    expect(text.height, tier).toBeGreaterThan(line * 1.5);
    // The ⋯ overlaps the first line (the header's first line can be the state's: see below).
    expect(menu.y, tier).toBeLessThan(text.y + line);
    if (tier !== "header") expect(menu.y + menu.height, tier).toBeGreaterThan(text.y);
    expect(Math.abs(menu.width - menu.height), tier).toBeLessThanOrEqual(1);
  }
  const header = demo.locator('.fa-entity[data-tier="header"]').first();
  const [state, name] = await Promise.all([box(header.locator(".fa-entity-badge")), box(header.locator(".fa-entity-name"))]);
  // Beside the name's first line, or on the line above it when a long word would not fit there.
  expect(state.y).toBeLessThan(name.y + 56);
  const more = await box(header.locator(".fa-entity-actions button").first());
  expect(Math.abs(state.y + state.height / 2 - (more.y + more.height / 2))).toBeLessThanOrEqual(2);
});

test("the header keeps the state beside the name's first line, a name with no spaces breaks, a number clamps, and false keeps one line @responsive", async ({ page }) => {
  await open(page, "/components/entity-identity", { scale: 1 });
  const demo = await show(page.getByTestId("entity-wrap"));
  const header = demo.locator('.fa-entity[data-tier="header"]').first();
  const [state, title] = await Promise.all([box(header.locator(".fa-entity-badge")), box(header.locator(".fa-entity-name"))]);
  expect(state.x).toBeGreaterThanOrEqual(title.x + title.width);
  expect(state.y).toBeLessThan(title.y + 28);
  const clamped = demo.locator('.fa-entity[data-wrap="lines"] .fa-entity-title');
  const line = await clamped.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  expect(Math.round((await box(clamped)).height)).toBe(Math.round(line * 2));
  await expect(clamped).toHaveAttribute("data-truncated", "");
  for (const tier of ["header", "compact", "row"]) {
    const entity = demo.locator(`.fa-entity[data-tier="${tier}"]`).first();
    const fits = await entity.evaluate((el) => {
      const name = el.querySelector(".fa-entity-name, .fa-entity-title .fa-entity-name") ?? el.querySelector(".fa-entity-title")!;
      name.textContent = "NORTHERNDISTRIBUTIONCENTREANDCOLDSTOREANNEXE0001";
      return name.scrollWidth <= name.clientWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
    });
    expect(fits, tier).toBe(true);
  }
  const plain = page.getByTestId("entity-row-sizes").locator(".fa-entity-title").first();
  await expect(plain).toHaveCSS("white-space", "nowrap");
});

test("a block's segments stack when a label does not fit, and the pill follows @responsive", async ({ page, isMobile }) => {
  await open(page, "/components/segmented", { width: 320 });
  const block = await show(page.getByTestId("segmented-stacked").locator(".fa-segmented"));
  await expect(block).toHaveAttribute("data-stacked", "");
  const segments = block.locator(":scope > button");
  for (const segment of await segments.all()) {
    expect(await reading(segment.locator(".fa-segmented-label"))).toEqual({ split: [], cut: false });
    if (isMobile) expect((await box(segment)).height).toBeGreaterThanOrEqual(44);
  }
  const pill = () =>
    block.evaluate((el) => {
      const indicator = el.querySelector<HTMLElement>(".fa-segmented-indicator")!;
      const chosen = el.querySelector<HTMLElement>(":scope > [data-pressed]")!;
      const start = parseFloat(indicator.style.getPropertyValue("--glide-start"));
      const length = parseFloat(indicator.style.getPropertyValue("--glide-extent")) - start - parseFloat(indicator.style.getPropertyValue("--glide-end"));
      return { axis: indicator.dataset.axis, top: Math.abs(indicator.offsetTop + start - chosen.offsetTop) <= 1, height: Math.abs(length - chosen.offsetHeight) <= 1, inline: Math.abs(indicator.offsetWidth - chosen.offsetWidth) <= 1 && Math.abs(indicator.offsetLeft - chosen.offsetLeft) <= 1 };
    });
  const placed = { axis: "y", top: true, height: true, inline: true };
  await expect.poll(pill).toEqual(placed);
  await segments.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(segments.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(segments.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect.poll(pill).toEqual(placed);
});

test("a block returns to one row when its labels fit @responsive", async ({ page }) => {
  await open(page, "/components/segmented", { scale: 1 });
  const demo = await show(page.getByTestId("segmented-stacked"));
  const block = demo.locator(".fa-segmented");
  await expect(block).toHaveAttribute("data-stacked", "");
  await demo.evaluate((el) => (el.style.width = "300px"));
  await expect(block).not.toHaveAttribute("data-stacked", "");
  const [first, second] = await Promise.all([box(block.locator(":scope > button").first()), box(block.locator(":scope > button").nth(1))]);
  expect(first.y).toBe(second.y);
  expect(Math.abs(first.width - second.width)).toBeLessThanOrEqual(1);
});

test("the active tab gives up its icon before its label @responsive", async ({ page }) => {
  await open(page, "/components/tabs", { scale: 1 });
  const demo = await show(page.getByTestId("tabs-tight"));
  const tab = demo.locator(".fa-tabs-list > .fa-tab");
  await expect(tab).toHaveCount(1);
  await expect(demo.locator(".fa-tabs-list")).toHaveAttribute("data-tight", "");
  await expect(tab.locator(".fa-icon")).toBeHidden();
  expect((await reading(tab.locator(".fa-tab-label"))).cut).toBe(false);
  await expect(tab).toHaveAccessibleName(/Settings/);
  await demo.evaluate((el) => (el.style.width = "400px"));
  await expect(demo.locator(".fa-tabs-list")).not.toHaveAttribute("data-tight", "");
  await expect(tab.first().locator(".fa-icon")).toBeVisible();
});

test("a long error is fully readable at 320px and 200% text @responsive", async ({ page }) => {
  await open(page, "/components/field", { width: 320 });
  const field = await show(page.getByTestId("field-message-narrow").locator(".fa-field"));
  const text = field.locator(".fa-field-message-text");
  expect((await reading(text)).cut).toBe(false);
  await expect(text).not.toHaveAttribute("data-truncated", "");
  await expect(text).not.toHaveAttribute("tabindex", "0");
  await expect(field.getByRole("textbox")).toHaveAccessibleDescription("Use a number that is not already taken by another order");
});

test("a wide field keeps its one reserved line with a precise pointer, and wraps on touch @responsive", async ({ page, isMobile }) => {
  await open(page, "/components/field", { width: 700, scale: 1 });
  const field = await show(page.getByTestId("field-message-narrow").locator(".fa-field"));
  await page.getByTestId("field-message-narrow").evaluate((el) => (el.style.width = "300px"));
  const slot = field.locator(".fa-field-message");
  const line = await slot.evaluate((el) => parseFloat(getComputedStyle(el).minHeight));
  await expect.poll(async () => (await box(slot)).height > line * 1.5).toBe(isMobile);
  const all = page.getByTestId("field-message-lines").locator(".fa-field-message");
  expect((await box(all)).height).toBeGreaterThan(line * 1.5);
});
