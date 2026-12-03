import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * #45 solid event colours, #46 heading tokens, #47 cell menus and the add strip, #48 row sizes,
 * #49 the resource list, #50 view labels beside actions, #54 the slot highlight under new events.
 * The roster planner places shifts from Monday of the current week; Wednesday is today.
 */

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-14T10:00:00"));
});

async function open(page: Page, testId = "scheduler-planner") {
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ mode: "light", palette: "graphite", density: "comfortable", motion: "reduced" })),
  );
  await page.goto("./components/scheduler");
  const demo = page.getByTestId(testId);
  await demo.scrollIntoViewIfNeeded();
  const planner = demo.getByRole("region", { name: "Cleaning roster" });
  await expect(planner.locator(".fa-sch-tl-row").first()).toBeVisible();
  return planner;
}

const lanes = (planner: Locator, title: string) => planner.getByRole("group", { name: title, exact: true }).locator(".fa-sch-tl-lanes");

/** The centre of a weekday column (0 = Monday; weekends hidden) in a row, at `y` of its height. */
async function cell(planner: Locator, title: string, column: number, y = 0.5) {
  const box = (await lanes(planner, title).boundingBox())!;
  return { x: box.x + ((column + 0.5) * box.width) / 5, y: box.y + box.height * y };
}

/** WCAG contrast of two CSS colours, resolved through a canvas. */
function contrast(page: Page, fg: string, bg: string) {
  return page.evaluate(
    ([a, b]) => {
      const one = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const rgb = (css: string) => {
        one.clearRect(0, 0, 1, 1);
        one.fillStyle = css;
        one.fillRect(0, 0, 1, 1);
        return [...one.getImageData(0, 0, 1, 1).data];
      };
      const lum = ([r, g, bl]: number[]) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(bl!);
      };
      const [x, y] = [lum(rgb(a!)), lum(rgb(b!))];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    },
    [fg, bg],
  );
}

test("solid cards read 4.5:1 in their own colours, and the heading row takes its tokens (#45, #46)", async ({ page }) => {
  const planner = await open(page);
  const cards = planner.locator('.fa-sch-ev[data-fill="solid"]');
  expect(await cards.count()).toBeGreaterThan(4);
  for (const card of await cards.all()) {
    const [fg, bg] = await card.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]);
    expect(await contrast(page, fg!, bg!), await card.innerText()).toBeGreaterThanOrEqual(4.5);
  }
  // Any colour a host stores: the text reads 4.5:1 whichever side of the crossover it is.
  const probe = cards.first();
  for (const colour of ["#dc2626", "#ef4444", "#f59e0b", "#facc15", "#22c55e", "#0ea5e9", "#2563eb", "#7c3aed", "#db2777", "#6b7280", "#767676", "#777777", "#ffffff", "#111827", "oklch(0.62 0.2 30)", "oklch(0.6 0.15 250)"]) {
    const [fg, bg] = await probe.evaluate((el, value) => {
      el.style.transition = "none";
      el.style.setProperty("--_tone", value);
      return [getComputedStyle(el).color, getComputedStyle(el).backgroundColor];
    }, colour);
    expect(await contrast(page, fg!, bg!), colour).toBeGreaterThanOrEqual(4.5);
  }
  await probe.evaluate((el) => el.style.removeProperty("--_tone"));
  // Draft purple takes white text; sent green too; the colours are the host's.
  const draft = planner.locator(".fa-sch-ev", { hasText: "Atrium windows" });
  expect(await draft.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(124, 58, 237)");

  const resolve = (token: string) =>
    planner.evaluate((el, name) => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = `var(${name})`;
      el.append(probe);
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    }, token);
  expect(await planner.locator(".fa-sch-tl-head").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await resolve("--accent-soft"));
  const today = planner.locator(".fa-sch-tl-day[data-today]");
  expect(await today.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await resolve("--accent"));
  const [todayFg, todayBg] = await today.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]);
  expect(await contrast(page, todayFg!, todayBg!)).toBeGreaterThanOrEqual(4.5);
});

test("the view switch keeps its labels beside the header's actions (#50)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const planner = await open(page);
  const views = planner.locator(".fa-sch-views .fa-segmented");
  await expect(views).toHaveAttribute("data-form", "full");
  await expect(views.getByRole("button", { name: "Week" })).toContainText("Week");
  // The actions come after the switch.
  const switchBox = (await planner.locator(".fa-sch-views").boundingBox())!;
  const actionsBox = (await planner.locator(".fa-sch-actions").boundingBox())!;
  expect(actionsBox.y + 1 >= switchBox.y || actionsBox.x >= switchBox.x).toBe(true);
});

test("a cell and a day heading open their menus, and an added shift shows at once (#47)", async ({ page }) => {
  const planner = await open(page);
  // Ivo's Wednesday is empty.
  const target = await cell(planner, "Ivo Rask", 2);
  await page.mouse.click(target.x, target.y, { button: "right" });
  const menu = page.getByRole("menu", { name: /^Actions for Ivo Rask, Wednesday,? 14 October$/ });
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: "Add shift here" }).click();
  await expect(lanes(planner, "Ivo Rask").getByRole("button", { name: /^New shift, Wednesday/ })).toBeVisible();

  await planner.locator('.fa-sch-tl-day[data-day="2026-10-15"]').click({ button: "right" });
  const heading = page.getByRole("menu", { name: /^Actions for Thursday,? 15 October$/ });
  await expect(heading).toBeVisible();
  await expect(heading.getByRole("menuitem")).toHaveText(["Go to day"]);
  await page.keyboard.press("Escape");

  // The keyboard cursor: Shift+F10 on the grid opens the menu for its cell.
  const grid = planner.getByRole("group", { name: /^Days, / });
  await grid.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menu", { name: /^Actions for Hana Velez, Wednesday,? 14 October$/ })).toBeVisible();
  await page.keyboard.press("Escape");
});

test("a full day keeps a strip for the +, under its shifts (#47)", async ({ page }) => {
  const planner = await open(page);
  const june = lanes(planner, "June Abara");
  await expect(june).toHaveAttribute("data-strip", "");
  // Over one of Tuesday's three shifts, the + shows in the strip under them.
  const card = june.locator(".fa-sch-ev", { hasText: "Lecture hall B" });
  await card.hover();
  const hover = june.locator(".fa-sch-tl-hover");
  await expect(hover).toHaveAttribute("data-show", "");
  const plus = (await hover.boundingBox())!;
  const last = (await june.locator(".fa-sch-ev", { hasText: "Lecture hall C" }).boundingBox())!;
  const row = (await june.boundingBox())!;
  expect(plus.y).toBeGreaterThanOrEqual(last.y + last.height - 1);
  expect(plus.y + plus.height).toBeLessThanOrEqual(row.y + row.height + 1);
  // Its column is Tuesday's.
  expect(Math.abs(plus.x + plus.width / 2 - (row.x + (1.5 * row.width) / 5))).toBeLessThan(4);
});

test("a quick-add popover anchors to the selection, and the new shift is not hidden under it (#54)", async ({ page }) => {
  const planner = await open(page);
  const target = await cell(planner, "Ivo Rask", 2);
  await page.mouse.click(target.x, target.y);
  const popover = page.getByRole("dialog", { name: "New shift" });
  await expect(popover).toBeVisible();
  await expect(lanes(planner, "Ivo Rask").locator(".fa-sch-tl-selection")).toHaveAttribute("data-show", "");
  await popover.getByRole("textbox", { name: "Shift" }).fill("Boiler room");
  await popover.getByRole("button", { name: "Add" }).click();
  const added = lanes(planner, "Ivo Rask").locator(".fa-sch-ev", { hasText: "Boiler room" });
  await expect(added).toBeVisible();
  await expect(lanes(planner, "Ivo Rask").locator(".fa-sch-tl-selection")).not.toHaveAttribute("data-show", "");
  // What is painted at the card's centre is the card.
  const box = (await added.boundingBox())!;
  expect(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x!, y!)?.closest(".fa-sch-ev")), [box.x + box.width / 2, box.y + box.height / 2])).toBe(true);

  // Closing without adding clears it too.
  const other = await cell(planner, "Kit Moreau", 3);
  await page.mouse.click(other.x, other.y);
  await expect(page.getByRole("dialog", { name: "New shift" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "New shift" })).toBeHidden();
  await expect(planner.locator(".fa-sch-tl-selection[data-show]")).toHaveCount(0);

  const axe = await new AxeBuilder({ page }).include('[data-testid="scheduler-planner"]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("on a phone the timeline lists each person beside the chosen day's shifts (#49)", async ({ page }) => {
  const planner = await open(page, "scheduler-planner-narrow");
  const strip = planner.getByRole("group", { name: "Days of the week" });
  await expect(strip.getByRole("button")).toHaveCount(7);
  await strip.getByRole("button").nth(1).click();
  const june = planner.getByRole("group", { name: "June Abara", exact: true });
  const heading = (await june.locator(".fa-sch-tl-resource").boundingBox())!;
  const list = (await june.locator(".fa-sch-tl-lanes").boundingBox())!;
  // Beside, not above.
  expect(list.x).toBeGreaterThanOrEqual(heading.x + heading.width - 1);
  expect(Math.abs(list.y - heading.y)).toBeLessThan(2);
  const cards = june.locator(".fa-sch-ev");
  await expect(cards).toHaveCount(3);
  const tops = await cards.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(new Set(tops.map(Math.round)).size).toBe(3);
  // Today's stripe lines up with the day's column.
  await strip.getByRole("button").nth(2).click();
  const stripe = (await planner.locator(".fa-sch-tl-stripe[data-today]").first().boundingBox())!;
  const lanesBox = (await planner.locator(".fa-sch-tl-lanes").first().boundingBox())!;
  expect(Math.abs(stripe.x - lanesBox.x)).toBeLessThan(2);
});

test("EntityIdentity rows come in three sizes (#48)", async ({ page }) => {
  await page.goto("./components/entity-identity");
  const demo = page.getByTestId("entity-row-sizes");
  await demo.scrollIntoViewIfNeeded();
  const sizes = await demo.locator(".fa-entity-glyph").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  const rem = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  expect(sizes[0]).toBeLessThan(sizes[1]!);
  expect(sizes[1]).toBeLessThan(sizes[2]!);
  expect(sizes[2]! / rem).toBeGreaterThanOrEqual(2.25);
  const titles = await demo.locator(".fa-entity-title").evaluateAll((els) => els.map((el) => Number.parseFloat(getComputedStyle(el).fontSize)));
  expect(titles[2]).toBeGreaterThan(titles[0]!);
});
