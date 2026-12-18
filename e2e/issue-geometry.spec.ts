import { expect, test } from "@playwright/test";

test("portrait tiles stay unframed in every glass variant", async ({ page }) => {
  await page.goto("/components/entity-identity");
  const tile = page.locator(".fa-tile-icon[data-portrait]").first();
  await expect(tile).toBeVisible();
  for (const variant of ["optical", "bezel", "hybrid", "snell"]) {
    await page.locator("html").evaluate((root, value) => {
      root.dataset.glassVariant = value;
      root.dataset.style = "glass";
      root.dataset.glass = "glass";
      root.dataset.glassRendering = "blur";
    }, variant);
    await expect(tile).toHaveCSS("background-image", "none");
    await expect(tile).toHaveCSS("box-shadow", "none");
    await expect(tile).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  }
});

test("narrow column headers truncate the text in a block beside the icon", async ({ page }) => {
  await page.goto("/components/data-table");
  const label = page.locator(".fa-dt-th-text").first();
  await expect(label).toBeVisible();
  const result = await label.evaluate(el => {
    const parent = el.parentElement!;
    parent.style.maxInlineSize = "90px";
    el.textContent = "Purchase order number";
    const icon = document.createElement("span");
    icon.className = "fa-dt-th-icon";
    icon.style.inlineSize = "16px";
    parent.prepend(icon);
    return [el.scrollWidth > el.clientWidth, getComputedStyle(el).display, getComputedStyle(el).textOverflow, icon.offsetWidth];
  });
  expect(result).toEqual([true, "block", "ellipsis", 16]);
});
