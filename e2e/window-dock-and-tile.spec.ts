import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/*
 * Window Manager dock placement (bottom/top/left/right/floating with move handle),
 * dockReserveSpace (zero workspace layout shift), and re-tiling a floating/snapped
 * window via title-bar control, context menu, dock context menu, and keyboard shortcut.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion: "reduced", mode: "light" })),
  );
  await page.goto("/components/workspace");
  await expect(page.getByTestId("mini-workspace")).toBeVisible({ timeout: 30_000 });
});

test("dock docks to bottom, top, left, right, and floats with a draggable move handle", async ({ page }) => {
  const mini = page.getByTestId("mini-workspace");
  await mini.scrollIntoViewIfNeeded();

  // Open two windows so the dock has entries.
  await mini.getByRole("button", { name: "Terminal" }).click();
  await mini.getByRole("button", { name: "Task manager" }).click();
  const dock = mini.locator(".fa-wm-dock");
  const stage = mini.locator(".fa-wm-workspace-stage");
  await expect(dock).toBeVisible();

  // Bottom (default): dock sits below the stage.
  const bottomStage = (await stage.boundingBox())!;
  const bottomDock = (await dock.boundingBox())!;
  expect(bottomDock.y).toBeGreaterThanOrEqual(bottomStage.y + bottomStage.height - 1);

  // Top: dock sits above the stage.
  await mini.getByRole("button", { name: "Top", exact: true }).click();
  await expect(dock).toHaveAttribute("data-position", "top");
  const topStage = (await stage.boundingBox())!;
  const topDock = (await dock.boundingBox())!;
  expect(topDock.y + topDock.height).toBeLessThanOrEqual(topStage.y + 1);

  // Left: vertical dock sits to the left of the stage.
  await mini.getByRole("button", { name: "Left", exact: true }).click();
  await expect(dock).toHaveAttribute("data-position", "left");
  await expect(dock).toHaveAttribute("data-orientation", "vertical");
  const leftStage = (await stage.boundingBox())!;
  const leftDock = (await dock.boundingBox())!;
  expect(leftDock.x + leftDock.width).toBeLessThanOrEqual(leftStage.x + 1);
  expect(leftDock.height).toBeGreaterThan(leftDock.width);

  // Right: vertical dock sits to the right of the stage.
  await mini.getByRole("button", { name: "Right", exact: true }).click();
  await expect(dock).toHaveAttribute("data-position", "right");
  const rightStage = (await stage.boundingBox())!;
  const rightDock = (await dock.boundingBox())!;
  expect(rightDock.x).toBeGreaterThanOrEqual(rightStage.x + rightStage.width - 1);

  // Floating: dock lives inside the stage and moves via its drag handle.
  await mini.getByRole("button", { name: "Floating", exact: true }).click();
  await expect(dock).toHaveAttribute("data-position", "floating");
  const handle = dock.getByRole("button", { name: "Move dock" });
  await expect(handle).toBeVisible();

  const beforeDrag = (await dock.boundingBox())!;
  const handleBox = (await handle.boundingBox())!;
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + 120, handleBox.y - 120, { steps: 8 });
  await page.mouse.up();

  const afterDrag = (await dock.boundingBox())!;
  expect(afterDrag.x).toBeGreaterThan(beforeDrag.x + 40);
  expect(afterDrag.y).toBeLessThan(beforeDrag.y - 40);

  // Keyboard arrow nudging on the floating handle works too.
  await handle.focus();
  await page.keyboard.press("ArrowRight");
  const afterKey = (await dock.boundingBox())!;
  expect(afterKey.x).toBeGreaterThan(afterDrag.x + 10);

  const axe = await new AxeBuilder({ page }).include('[data-testid="mini-workspace"]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("dockReserveSpace prevents workspace shift when opening and closing windows", async ({ page }) => {
  const mini = page.getByTestId("mini-workspace");
  await mini.scrollIntoViewIfNeeded();
  const stage = mini.locator(".fa-wm-workspace-stage");
  const dock = mini.locator(".fa-wm-dock");

  // Enable reserve dock space while no windows are open.
  await mini.getByRole("switch", { name: "Reserve dock space" }).click();
  await expect(dock).toBeVisible();
  await expect(dock).toHaveAttribute("data-empty", "");
  const emptyStage = (await stage.boundingBox())!;

  // Opening a window keeps the stage height exact (0px shift).
  await mini.getByRole("button", { name: "Terminal" }).click();
  await expect(dock).not.toHaveAttribute("data-empty");
  const openStage = (await stage.boundingBox())!;
  expect(Math.abs(openStage.height - emptyStage.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(openStage.width - emptyStage.width)).toBeLessThanOrEqual(1);

  // Works on vertical edges too (left).
  await mini.getByRole("button", { name: "Left", exact: true }).click();
  const leftOpenStage = (await stage.boundingBox())!;
  await mini.locator('[data-window-kind="gallery.terminal"]').getByRole("button", { name: "Close Terminal" }).click();
  await expect(dock).toHaveAttribute("data-empty", "");
  const leftEmptyStage = (await stage.boundingBox())!;
  expect(Math.abs(leftEmptyStage.width - leftOpenStage.width)).toBeLessThanOrEqual(1);
});

test("floating or snapped windows can re-tile via button, title-bar menu, and dock menu", async ({ page }) => {
  const mini = page.getByTestId("mini-workspace");
  await mini.scrollIntoViewIfNeeded();

  await mini.getByRole("button", { name: "Terminal" }).click();
  const win = mini.locator('[data-window-kind="gallery.terminal"]');
  await expect(win).toHaveAttribute("data-state", "floating");

  // 1. Snap via title-bar context menu -> Snap submenu -> Right half.
  await win.locator(".fa-window-appbar").click({ button: "right" });
  const snapTrigger = page.getByRole("menuitem", { name: "Snap" });
  await expect(snapTrigger).toBeVisible();
  await snapTrigger.hover();
  await page.getByRole("menuitem", { name: "Right half" }).click();
  await expect(win).toHaveAttribute("data-snap", "right-half");

  // 2. Re-tile (re-dock beside the page) via the title-bar Tile control button.
  await win.getByRole("button", { name: "Tile beside the page Terminal" }).click();
  await expect(win).toHaveAttribute("data-state", "tiled");
  await expect(mini.locator(".fa-wm-workspace-stage")).toHaveAttribute("data-columns", "2");

  // 3. Float again via the dock item context menu, then re-tile via dock item context menu.
  const dockItem = mini.locator(".fa-wm-dock-item").first();
  await dockItem.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Float" }).click();
  await expect(win).toHaveAttribute("data-state", "floating");

  await dockItem.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Tile beside the page" }).click();
  await expect(win).toHaveAttribute("data-state", "tiled");
});

test("Arrange windows respects available columns, keeps the focused frame and recovers on grow", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  const mini = page.getByTestId("mini-workspace");
  const stage = mini.locator(".fa-wm-workspace-stage");
  await mini.evaluate(el => { el.style.width = "1260px"; });
  await page.locator("html").evaluate(el => { el.dataset.style = "flat"; });
  for (const title of ["Terminal", "Task manager"]) {
    await mini.getByRole("button", { name: title, exact: true }).click();
    const frame = mini.locator(".fa-wm-window[data-focused]");
    await expect(frame).toHaveCSS("outline-style", "solid");
    await frame.getByRole("button", { name: /Tile beside the page/ }).click();
  }
  await expect(stage).toHaveAttribute("data-columns", "2");
  const active = mini.locator(".fa-wm-window[data-focused]");
  const id = await active.getAttribute("data-window-id");
  expect(await active.evaluate(el => parseFloat(getComputedStyle(el).overflowClipMargin))).toBeGreaterThan(0);
  const arrange = mini.getByRole("button", { name: "Arrange windows" });
  await arrange.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitemradio", { name: "Side by side" }).click();
  await expect(page.getByRole("menu", { name: "Arrange windows" })).toBeHidden();
  await expect(stage).toHaveAttribute("data-columns", "3");
  await expect(active).toHaveAttribute("data-window-id", id!);
  await expect(active).toHaveCSS("outline-style", "solid");
  await mini.evaluate(el => { el.style.width = "840px"; });
  await expect(stage).toHaveAttribute("data-columns", "2");
  await mini.evaluate(el => { el.style.width = "1260px"; });
  await expect(stage).toHaveAttribute("data-columns", "3");
  await arrange.click();
  await page.getByRole("menuitemradio", { name: "Stacked" }).click();
  await expect(stage).toHaveAttribute("data-columns", "2");
  const divider = stage.locator(".fa-wm-split-handle");
  await divider.press("ArrowRight");
  await expect(divider).toHaveAttribute("aria-valuenow", "52");
  await arrange.click();
  await page.getByRole("menuitem", { name: "Reset split sizes" }).click();
  await expect(divider).toHaveAttribute("aria-valuenow", "50");
  const terminal = mini.locator('[data-window-kind="gallery.terminal"]');
  const tasks = mini.locator('[data-window-kind="gallery.processes"]');
  const original = await terminal.elementHandle();
  await arrange.click();
  await page.getByRole("menuitem", { name: /^Task manager/ }).click();
  await expect.poll(async () => (await tasks.boundingBox())!.y < (await terminal.boundingBox())!.y).toBe(true);
  expect(await original!.evaluate(node => node.isConnected)).toBe(true);
  await page.locator("html").evaluate(el => { el.dataset.mode = "dark"; });
  await terminal.locator(".fa-window-body").click();
  await expect(terminal).toHaveCSS("outline-style", "solid");
  await expect(tasks).not.toHaveAttribute("data-focused", "");
});
