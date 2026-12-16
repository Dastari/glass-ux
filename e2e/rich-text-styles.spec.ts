import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem(
      "glass-ux.appearance.v1",
      JSON.stringify({ mode: "light", palette: "graphite", density: "comfortable", motion: "still" }),
    ),
  );
  await page.goto("./components/rich-text-input");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  const demo = page.getByTestId("rich-text-html-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.getByRole("textbox", { name: "Reply" })).toBeVisible();
  return demo;
}

test.describe("RichTextInput HTML text styles", () => {
  test("applies colour, highlight, font and font size and keeps them in the HTML value", async ({ page }) => {
    const demo = await open(page);
    const value = demo.getByTestId("rich-text-html-value");

    // Markdown demo must not render HTML style controls.
    const markdownDemo = page.getByTestId("rich-text-demo");
    await expect(markdownDemo.getByRole("button", { name: /^Font:/ })).toHaveCount(0);
    await expect(markdownDemo.getByRole("button", { name: /^Text colour:/ })).toHaveCount(0);

    // Type a line at the top and select it.
    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await page.keyboard.type("Styled reply");
    await page.keyboard.press("Shift+Home");

    // Pick text colour.
    await demo.getByRole("button", { name: /^Text colour:/ }).click();
    await page.getByRole("button", { name: "Red", exact: true }).click();
    await expect(value).toContainText("color: #b91c1c");
    await expect(demo.getByRole("button", { name: "Text colour: Red" })).toBeVisible();

    // Pick highlight colour.
    await demo.getByRole("button", { name: /^Highlight colour:/ }).click();
    await page.getByRole("button", { name: "Yellow", exact: true }).click();
    await expect(value).toContainText("background-color: #fef08a");

    // Pick font family.
    await demo.getByRole("button", { name: /^Font:/ }).click();
    await page.getByRole("menuitemradio", { name: "Serif", exact: true }).click();
    await expect(value).toContainText("font-family: Georgia");
    await expect(demo.getByRole("button", { name: "Font: Serif" })).toBeVisible();

    // Pick font size.
    await demo.getByRole("button", { name: /^Font size:/ }).click();
    await page.getByRole("menuitemradio", { name: "Large", exact: true }).click();
    await expect(value).toContainText("font-size: 18px");
    await expect(demo.getByRole("button", { name: "Font size: Large" })).toBeVisible();

    // No discard occurred during normal editing.
    await expect(demo.getByTestId("rich-text-html-discarded")).toHaveText("None");

    const results = await new AxeBuilder({ page })
      .include('[data-testid="rich-text-html-demo"]')
      .options({ iframes: false })
      .setLegacyMode(true)
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test("operates font and colour controls from the keyboard", async ({ page }) => {
    const demo = await open(page);
    const value = demo.getByTestId("rich-text-html-value");

    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await page.keyboard.type("Keyboard text");
    await page.keyboard.press("Shift+Home");

    // Move across the toolbar with roving ArrowRight from Strikethrough to Font, open with Enter, pick Monospace.
    const strike = demo.getByRole("button", { name: "Strikethrough", exact: true });
    await strike.focus();
    await page.keyboard.press("ArrowRight");
    const fontBtn = demo.getByRole("button", { name: /^Font:/ });
    await expect(fontBtn).toBeFocused();
    await page.keyboard.press("Enter");
    const monoItem = page.getByRole("menuitemradio", { name: "Monospace", exact: true });
    await expect(monoItem).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(value).toContainText("Courier New");

    // Open text colour popover from keyboard, close with Escape, confirm focus returns to trigger.
    const colorBtn = demo.getByRole("button", { name: /^Text colour:/ });
    await colorBtn.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Blue", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(colorBtn).toBeFocused();
  });

  test("collapses text style controls into the overflow menu at narrow widths and reports discards on paste", async ({ page }) => {
    const demo = await open(page);
    const root = demo.locator(".fa-rich-text").first();
    const value = demo.getByTestId("rich-text-html-value");

    // Narrow width triggers the overflow Text styles menu.
    await root.evaluate((el) => {
      el.style.width = "360px";
    });
    const overflowBtn = demo.getByRole("button", { name: "Text styles", exact: true });
    await expect(overflowBtn).toBeVisible();
    await expect(demo.getByRole("button", { name: /^Font:/ })).toHaveCount(0);

    // Toolbar controls stay inside the narrow container without horizontal overflow.
    const toolbarFits = await root.evaluate((el) => {
      const toolbar = el.querySelector<HTMLElement>(".fa-rich-text-toolbar")!;
      return toolbar.scrollWidth <= toolbar.clientWidth + 1;
    });
    expect(toolbarFits).toBe(true);

    // Apply a font and a text colour through the overflow submenus.
    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await page.keyboard.type("Narrow reply");
    await page.keyboard.press("Shift+Home");

    await overflowBtn.click();
    await page.getByRole("menuitem", { name: "Font", exact: true }).hover();
    await page.getByRole("menuitemradio", { name: "Serif", exact: true }).click();
    await expect(value).toContainText("font-family: Georgia");

    await overflowBtn.click();
    await page.getByRole("menuitem", { name: "Text colour", exact: true }).hover();
    await page.getByRole("menuitemradio", { name: "Blue", exact: true }).click();
    await expect(value).toContainText("color: #1d4ed8");

    // Paste HTML with a dropped border style and unsafe attribute; check the discard report line.
    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/html", '<div onclick="alert(1)" style="border: 1px solid red">Pasted</div>');
      data.setData("text/plain", "Pasted");
      document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(demo.getByTestId("rich-text-html-discarded")).toContainText("paste");
    await expect(demo.getByTestId("rich-text-html-discarded")).toContainText("onclick");
    await expect(demo.getByTestId("rich-text-html-discarded")).toContainText("border");

    const results = await new AxeBuilder({ page })
      .include('[data-testid="rich-text-html-demo"]')
      .options({ iframes: false })
      .setLegacyMode(true)
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});
