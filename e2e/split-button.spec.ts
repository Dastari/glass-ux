import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("SplitButton runs its main action, opens its menu by mouse and keyboard, and joins its halves", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ mode: "light", palette: "graphite", density: "comfortable", motion: "full" })),
  );
  await page.goto("./components/split-button");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();

  const variants = page.getByRole("region", { name: "Variants" });
  const last = variants.getByText(/^Last action:/);
  await variants.getByRole("button", { name: "Send", exact: true }).click();
  await expect(last).toHaveText("Last action: Sent");

  // The halves meet with no gap and the same height.
  const main = variants.getByRole("button", { name: "Send", exact: true });
  const chevron = variants.getByRole("button", { name: "More options for Send" });
  const [a, b] = [await main.boundingBox(), await chevron.boundingBox()];
  expect(Math.abs(a!.x + a!.width - b!.x)).toBeLessThanOrEqual(1.5);
  expect(a!.height).toBeCloseTo(b!.height, 0);

  // The menu opens under the chevron, aligned to its end.
  await chevron.click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(Math.abs(box!.x + box!.width - (b!.x + b!.width))).toBeLessThanOrEqual(2);
  expect(box!.y).toBeGreaterThan(b!.y + b!.height - 1);
  await page.getByRole("menuitem", { name: "Send Monday at 8:00 am" }).click();
  await expect(last).toHaveText("Last action: Scheduled for Monday");
  await expect(chevron).toBeFocused();

  // Keyboard: the chevron opens on Enter and items take arrow keys.
  await chevron.press("Enter");
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Send tomorrow at 8:00 am" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(menu).toBeHidden();
  await expect(last).toHaveText("Last action: Choosing a time");

  // A remembered choice relabels the main half.
  await page.getByRole("button", { name: "More options for Squash and merge" }).click();
  await page.getByRole("menuitemradio", { name: "Rebase and merge" }).click();
  await expect(page.getByRole("button", { name: "Rebase and merge", exact: true })).toBeVisible();

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
