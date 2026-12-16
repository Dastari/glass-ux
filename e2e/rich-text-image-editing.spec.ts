import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, mode: "light" | "dark" = "light") {
  await page.addInitScript(
    (m) =>
      localStorage.setItem(
        "glass-ux.appearance.v1",
        JSON.stringify({ mode: m, palette: "graphite", density: "comfortable", motion: "still" }),
      ),
    mode,
  );
  await page.goto("./components/rich-text-input");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  const demo = page.getByTestId("rich-text-image-demo");
  await demo.scrollIntoViewIfNeeded();
  return demo;
}

test.describe("RichTextInput image editing", () => {
  test("edits alt text, drag-resizes keeping aspect ratio, centres, undoes and passes axe", async ({ page }) => {
    const demo = await open(page);
    const value = demo.getByTestId("rich-text-image-value");
    const img = demo.locator(".fa-rich-text-editable img");
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(240);

    // Select the image by clicking it
    await img.click();
    const popover = page.getByRole("dialog", { name: "Image options" });
    await expect(popover).toBeVisible();

    // Edit alt text
    const altInput = popover.getByLabel("Alternative text");
    await expect(altInput).toHaveValue("Harbour berth map");
    await altInput.fill("Ferry berth layout");
    await expect(value).toContainText('alt="Ferry berth layout"');

    // Drag-resize from the inline-end handle and verify aspect ratio (240x120 = 2:1) is preserved
    const handle = demo.locator('.fa-rich-text-image-handle[data-edge="end"]');
    await expect(handle).toBeVisible();
    const box = (await handle.boundingBox())!;
    const startX = box.x + box.width / 2;
    const startY = box.y + box.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 80, startY, { steps: 6 });
    await page.mouse.up();

    await expect(value).toContainText('width="320"');
    const afterResize = (await value.textContent())!;
    const widthMatch = /width="(\d+)"/.exec(afterResize);
    const heightMatch = /height="(\d+)"/.exec(afterResize);
    expect(widthMatch).not.toBeNull();
    expect(heightMatch).not.toBeNull();
    const newWidth = Number(widthMatch![1]);
    const newHeight = Number(heightMatch![1]);
    expect(newWidth).toBeGreaterThan(280);
    expect(Math.abs(newWidth / newHeight - 2)).toBeLessThan(0.05);

    // Centre alignment
    await popover.getByRole("button", { name: "Centre" }).click();
    await expect(value).toContainText('<p style="text-align: center"><img');
    await expect(value).toContainText('style="display: block; margin: 0 auto"');

    // Accessibility check while image is selected and popover is open
    const results = await new AxeBuilder({ page })
      .include('[data-testid="rich-text-image-demo"]')
      .include(".fa-rich-text-image-popover")
      .setLegacyMode(true)
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // Undo restores alignment (still resized)
    await page.keyboard.press("ControlOrMeta+z");
    await expect(value).not.toContainText("margin: 0 auto");
    await expect(value).toContainText(`width="${newWidth}"`);

    // Second undo restores original size (240x120)
    await page.keyboard.press("ControlOrMeta+z");
    await expect(value).toContainText('width="240" height="120"');

    // Exported HTML contains no editor chrome, selection attributes, or theme classes
    const exported = (await value.textContent())!;
    expect(exported).not.toMatch(/fa-|data-selected|data-align|contenteditable/);
  });

  test("exports identical HTML in light and dark modes", async ({ page }) => {
    const editAndRead = async (mode: "light" | "dark") => {
      const demo = await open(page, mode);
      const value = demo.getByTestId("rich-text-image-value");
      const img = demo.locator(".fa-rich-text-editable img");
      await img.click();
      const popover = page.getByRole("dialog", { name: "Image options" });
      await expect(popover).toBeVisible();
      await popover.getByLabel("Alternative text").fill("Berth diagram");
      const widthInput = popover.getByLabel("Width");
      await widthInput.fill("200");
      await widthInput.press("Enter");
      await popover.getByRole("button", { name: "Centre" }).click();
      await expect(value).toContainText('width="200" height="100"');
      await expect(value).toContainText('alt="Berth diagram"');
      await expect(value).toContainText("margin: 0 auto");
      return (await value.textContent())!;
    };

    const lightHtml = await editAndRead("light");
    const darkHtml = await editAndRead("dark");
    expect(darkHtml).toBe(lightHtml);
  });
});
