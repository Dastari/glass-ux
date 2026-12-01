import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/* #41: meters where low is bad. #43: controls in DataTable cells join the row's tab stop. */

test("Tab from the focused row reaches its copy buttons, then leaves the table", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("./components/data-table");
  const demo = page.getByTestId("dt-copy");
  await demo.scrollIntoViewIfNeeded();
  const rows = demo.locator(".fa-dt-row[data-row-id]");
  await expect(rows).toHaveCount(3);
  const copies = (index: number) => rows.nth(index).getByRole("button", { name: /^Copy (serial number|MAC address)$/ });
  // Space is kept at rest: the button is laid out but transparent until the row is hovered or focused.
  const serial = copies(1).first();
  expect(await serial.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
  const restWidth = (await rows.nth(1).locator(".fa-dt-cell").nth(1).boundingBox())!.width;

  await rows.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(copies(1).first()).toBeFocused();
  expect(await copies(1).first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await page.keyboard.press("Tab");
  await expect(copies(1).nth(1)).toBeFocused();
  await page.keyboard.press("Tab");
  // Out of the table: no other row's buttons were stops.
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-testid="dt-copy"] .fa-dt-rows')))).toBe(false);
  await page.keyboard.press("Shift+Tab");
  await expect(copies(1).nth(1)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(rows.nth(1)).toBeFocused();
  // Nothing moved while the buttons showed.
  expect((await rows.nth(1).locator(".fa-dt-cell").nth(1).boundingBox())!.width).toBeCloseTo(restWidth, 1);

  // Pressing it copies and says so.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(copies(1).first()).toHaveAttribute("data-status", "success");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("5CG2207QKD");

  const axe = await new AxeBuilder({ page }).include('[data-testid="dt-copy"]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("A low-is-bad meter warns at the bottom and says so", async ({ page }) => {
  await page.goto("./components/meter");
  const demo = page.getByTestId("meter-low-bad");
  await demo.scrollIntoViewIfNeeded();
  const meters = demo.getByRole("meter");
  await expect(meters).toHaveCount(3);
  await expect(meters.nth(0)).toHaveAttribute("aria-valuetext", "86%");
  await expect(meters.nth(1)).toHaveAttribute("aria-valuetext", "18%, low");
  await expect(meters.nth(2)).toHaveAttribute("aria-valuetext", "6 of 60 minutes, very low");
  const roots = demo.locator(".fa-meter");
  const colour = (index: number, token: string) =>
    roots.nth(index).evaluate((el, name) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${name})`;
      el.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el.querySelector(".fa-meter-indicator")!).backgroundColor, value];
    }, token);
  const [healthy, success] = await colour(0, "--success");
  expect(healthy).toBe(success);
  const [low, warning] = await colour(1, "--warning");
  expect(low).toBe(warning);
  const [empty, danger] = await colour(2, "--danger");
  expect(empty).toBe(danger);
  // The tick marks 25% of the track.
  const track = (await roots.nth(1).locator(".fa-meter-track").boundingBox())!;
  const mark = (await roots.nth(1).locator(".fa-meter-mark").boundingBox())!;
  expect((mark.x - track.x) / track.width).toBeCloseTo(0.25, 2);
});
