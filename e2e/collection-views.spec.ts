import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, path: string) {
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ mode: "light", palette: "graphite", density: "comfortable", motion: "full" })),
  );
  await page.goto(path);
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
}

test.describe("ViewTabs", () => {
  test("counts views, marks exceptions, and saves an edit as a new view", async ({ page }) => {
    await open(page, "./components/view-tabs");
    const tabs = page.getByRole("tablist", { name: "Ticket views", exact: true });
    await tabs.scrollIntoViewIfNeeded();
    await expect(tabs.getByRole("tab", { name: /^Open\s*9$/ })).toBeVisible();
    await expect(tabs.getByRole("tab", { name: /^Breached\s*3\s*Needs attention$/ })).toBeVisible();
    await expect(tabs.locator(".fa-tab-status")).toHaveCount(2);

    // An edit marks the open view and its menu, and the count follows it.
    await page.getByRole("searchbox", { name: /Search tickets/ }).first().fill("VPN");
    await expect(tabs.getByRole("tab", { name: /^Open\s*1\s*Unsaved changes$/ })).toBeVisible();
    await page.getByRole("button", { name: "Open view options, edited" }).click();
    await page.getByRole("menuitem", { name: "Save as new view…" }).click();
    const dialog = page.getByRole("dialog", { name: "Save view" });
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByText("Enter a name for the view")).toBeVisible();
    await dialog.getByRole("textbox", { name: "Name" }).fill("VPN");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(tabs.getByRole("tab", { name: /^VPN\s*1$/ })).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { name: /^Open\s*9$/ })).toBeVisible();

    // A person's own view can be deleted; a built-in one cannot.
    await page.getByRole("button", { name: "VPN view options" }).click();
    await page.getByRole("menuitem", { name: "Delete VPN" }).click();
    await expect(tabs.getByRole("tab", { name: /^VPN/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Open view options", exact: true }).first().click();
    await expect(page.getByRole("menuitem", { name: "Delete Open" })).toHaveCount(0);
    await page.keyboard.press("Escape");

    const result = await new AxeBuilder({ page }).include(".fa-view-tabs").analyze();
    expect(result.violations).toEqual([]);
  });
});

test.describe("PivotGrid", () => {
  test("moves between cells with the arrow keys and activates a cell", async ({ page }) => {
    await open(page, "./components/pivot-grid");
    const grid = page.getByRole("grid", { name: "Work orders by site and stage" });
    await grid.scrollIntoViewIfNeeded();
    const first = grid.getByRole("gridcell", { name: "Harbour Depot, Logged: 2 work orders" });
    await expect(first).toHaveAttribute("tabindex", "0");
    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(grid.getByRole("gridcell", { name: "Harbour Depot, Scheduled: 1 work order" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(grid.getByRole("gridcell", { name: "Cedar Substation, Scheduled: 2 work orders" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(grid.getByRole("gridcell", { name: "Cedar Substation, Done: 1 work order" })).toBeFocused();
    await page.keyboard.press("Control+Home");
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Opened Harbour Depot, Logged")).toBeVisible();
    // An empty cell does not activate.
    await grid.getByRole("gridcell", { name: "North Yard, Logged: none" }).click();
    await expect(page.getByText("Opened Harbour Depot, Logged")).toBeVisible();

    const result = await new AxeBuilder({ page }).include(".fa-pivot").analyze();
    expect(result.violations).toEqual([]);
  });

  test("keeps headings in view while a narrow grid scrolls", async ({ page }) => {
    await open(page, "./components/pivot-grid");
    const scroller = page.locator(".fa-pivot").nth(2);
    await scroller.scrollIntoViewIfNeeded();
    const corner = scroller.locator(".fa-pivot-corner");
    const before = (await corner.boundingBox())!;
    await scroller.evaluate((element) => element.scrollTo({ left: 200, top: 80 }));
    const after = (await corner.boundingBox())!;
    expect(Math.abs(after.x - before.x)).toBeLessThan(1);
    expect(Math.abs(after.y - before.y)).toBeLessThan(1);
  });
});

test.describe("RecordPane", () => {
  test("steps with J and K and acts with a shortcut, moving on", async ({ page }) => {
    await open(page, "./components/record-pane");
    const pane = page.getByRole("region", { name: "Request" });
    await pane.scrollIntoViewIfNeeded();
    await expect(pane.getByText("1 of 5")).toBeVisible();
    await pane.focus();
    await page.keyboard.press("j");
    await expect(pane.getByRole("heading", { name: "Thermal camera" })).toBeVisible();
    await expect(pane.getByText("2 of 5")).toBeVisible();
    await page.keyboard.press("k");
    await expect(pane.getByRole("heading", { name: "Standing desks (4)" })).toBeVisible();
    await page.keyboard.press("a");
    await expect(pane.getByRole("heading", { name: "Thermal camera" })).toBeVisible();
    await expect(pane.getByText("1 of 4")).toBeVisible();
    await expect(page.getByText("Decided: PR-3104 approved")).toBeVisible();
    // Previous stays focusable at the start, so focus is not lost.
    await pane.getByRole("button", { name: "Previous record" }).focus();
    await expect(pane.getByRole("button", { name: "Previous record" })).toHaveAttribute("aria-disabled", "true");

    const result = await new AxeBuilder({ page }).include(".fa-record-pane").analyze();
    expect(result.violations).toEqual([]);
  });
});
