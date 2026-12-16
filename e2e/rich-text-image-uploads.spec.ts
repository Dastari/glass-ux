import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Tiny valid 1x1 PNG (67 bytes), base64-encoded so Playwright can build real image Files in-page.
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=";

async function open(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem(
      "glass-ux.appearance.v1",
      JSON.stringify({ mode: "light", palette: "graphite", density: "comfortable", motion: "still" }),
    ),
  );
  await page.goto("./components/rich-text-input");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  const demo = page.getByTestId("rich-text-uploads-demo");
  await demo.scrollIntoViewIfNeeded();
  return demo;
}

test.describe("RichTextInput inline image uploads", () => {
  test("pastes a slow upload, drops a failing upload, retries it, never leaks blob URLs, and passes axe", async ({
    page,
  }) => {
    const demo = await open(page);
    const editor = demo.getByRole("textbox", { name: "Message with inline images" });
    const send = demo.getByRole("button", { name: "Send" });
    const status = demo.getByTestId("rich-text-uploads-status");
    const assets = demo.getByTestId("rich-text-uploads-assets");
    const value = demo.getByTestId("rich-text-uploads-value");

    await expect(send).toBeEnabled();
    await expect(status).toHaveText("Pending: 0 · Failed: 0");

    // 1. Paste a slow-uploading image file at the caret.
    await editor.click();
    await editor.evaluate((element, base64) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const file = new File([bytes], "harbour-map.png", { type: "image/png" });
      const data = new DataTransfer();
      data.items.add(file);
      element.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, PNG_BASE64);

    // Pending placeholder appears, Send is disabled, value has no placeholder or blob URL.
    await expect(demo.getByText("Uploading harbour-map.png…")).toBeVisible();
    await expect(demo.getByRole("button", { name: "Cancel" })).toBeVisible();
    await expect(send).toBeDisabled();
    await expect(status).toHaveText("Pending: 1 · Failed: 0");
    await expect(value).not.toContainText("blob:");
    await expect(value).not.toContainText("Uploading");

    // Wait for upload to complete -> image is resolved, Send re-enables, assets lists cid + id.
    await expect(demo.getByText("Uploading harbour-map.png…")).toBeHidden();
    await expect(send).toBeEnabled();
    await expect(status).toHaveText("Pending: 0 · Failed: 0");
    await expect(value).toContainText('src="cid:asset-1@northstar.example"');
    await expect(value).not.toContainText("blob:");
    await expect(value).not.toContainText('"asset-1"');
    await expect(assets).toContainText("cid:asset-1@northstar.example (asset-1)");
    await expect
      .poll(() =>
        demo
          .locator(".fa-rich-text-image img")
          .first()
          .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);

    // 2. Drop a failing image file (filename includes "fail" so first attempt fails).
    const box = (await editor.boundingBox())!;
    await editor.evaluate(
      (element, { base64, x, y }) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const file = new File([bytes], "fail-chart.png", { type: "image/png" });
        const data = new DataTransfer();
        data.items.add(file);
        element.dispatchEvent(
          new DragEvent("drop", {
            dataTransfer: data,
            clientX: x,
            clientY: y,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
      { base64: PNG_BASE64, x: box.x + 24, y: box.y + 20 },
    );

    // Fails -> actionable message with Retry and Remove; Send stays disabled.
    await expect(demo.getByText(/fail-chart\.png failed:/)).toBeVisible();
    const retry = demo.getByRole("button", { name: "Retry" });
    await expect(retry).toBeVisible();
    await expect(demo.getByRole("button", { name: "Remove" })).toBeVisible();
    await expect(send).toBeDisabled();
    await expect(status).toHaveText("Pending: 0 · Failed: 1");
    await expect(value).not.toContainText("blob:");

    // Accessibility check while the failed placeholder is mounted.
    const failedAxe = await new AxeBuilder({ page })
      .include('[data-testid="rich-text-uploads-demo"]')
      .analyze();
    expect(failedAxe.violations.map((v) => v.id)).toEqual([]);

    // 3. Retry -> succeeds on second attempt, Send re-enables, both assets reported.
    await retry.click();
    await expect(demo.getByText("Uploading fail-chart.png…")).toBeVisible();
    await expect(send).toBeDisabled();
    await expect(demo.getByText("Uploading fail-chart.png…")).toBeHidden();
    await expect(send).toBeEnabled();
    await expect(status).toHaveText("Pending: 0 · Failed: 0");
    await expect(value).toContainText('src="cid:asset-2@northstar.example"');
    await expect(value).not.toContainText("blob:");
    await expect(assets).toContainText("cid:asset-2@northstar.example (asset-2)");

    // Accessibility check after all uploads settle.
    const settledAxe = await new AxeBuilder({ page })
      .include('[data-testid="rich-text-uploads-demo"]')
      .analyze();
    expect(settledAxe.violations.map((v) => v.id)).toEqual([]);
  });
});
