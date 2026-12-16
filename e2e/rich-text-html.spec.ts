import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, mode: "light" | "dark" = "light") {
  await page.addInitScript(
    (m) => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ mode: m, palette: "graphite", density: "comfortable", motion: "still" })),
    mode,
  );
  await page.goto("./components/rich-text-input");
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  const demo = page.getByTestId("rich-text-html-demo");
  await demo.scrollIntoViewIfNeeded();
  return demo;
}

test.describe("RichTextInput HTML format", () => {
  test("keeps a quoted newsletter unchanged while a reply is typed above it", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("harbour.example")) external.push(request.url());
    });
    const demo = await open(page);
    const value = demo.getByTestId("rich-text-html-value");
    const before = (await value.textContent())!;
    const quote = before.slice(before.indexOf('<blockquote type="cite">'));

    // The kept block is drawn in a frame sized to its content, with the logo resolved from cid:.
    const frame = demo.getByTitle("Preview of content kept with its original formatting");
    await expect(frame).toBeVisible();
    const inside = demo.frameLocator("iframe.fa-rich-text-kept-frame");
    await expect(inside.getByRole("heading", { name: "Ferry timetable changes" })).toBeVisible();
    await expect.poll(async () => (await frame.boundingBox())!.height).toBeGreaterThan(200);
    await expect
      .poll(() => inside.getByRole("img", { name: "Harbour Weekly" }).evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);

    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await page.keyboard.type("See you on the 3rd.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Sam");
    await expect(value).toHaveText(/^<p>See you on the 3rd\.<\/p><p>Sam<\/p><p>On 14 December 2026/);
    // The quote exactly as it came, then the paragraph kept after the last kept block.
    const after = (await value.textContent())!;
    expect(after.endsWith(`${quote}<p><br></p>`)).toBe(true);
    await expect(demo.getByTestId("rich-text-html-text")).toContainText("See you on the 3rd.\n\nSam");

    // Undo takes the reply back out; the quote is untouched throughout.
    await page.keyboard.press("ControlOrMeta+z");
    await expect(value).not.toContainText("Sam");
    expect((await value.textContent())!).toContain(quote);
    expect(external).toEqual([]);

    // The kept frame runs no scripts, so axe cannot enter it; its content is the sender's.
    const results = await new AxeBuilder({ page }).include('[data-testid="rich-text-html-demo"]').options({ iframes: false }).setLegacyMode(true).analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });

  test("pastes a table as a kept block and turns a kept block into text", async ({ page }) => {
    const demo = await open(page);
    const value = demo.getByTestId("rich-text-html-value");
    await demo.getByRole("button", { name: "Reply at the top" }).click();
    await expect(demo.getByRole("textbox", { name: "Reply" })).toBeFocused();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/html", '<meta charset="utf-8"><p>Rota</p><table><tr><td>Mon</td><td onclick="alert(1)">Ana</td></tr></table>');
      data.setData("text/plain", "Rota\nMon\tAna");
      document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(value).toContainText("<table><tbody><tr><td>Mon</td><td>Ana</td></tr></tbody></table>");
    await expect(value).not.toContainText("onclick");
    await expect(demo.locator("iframe.fa-rich-text-kept-frame")).toHaveCount(2);

    await demo.getByRole("button", { name: "Edit as text" }).first().click();
    await expect(demo.locator("iframe.fa-rich-text-kept-frame")).toHaveCount(1);
    await expect(value).not.toContainText("<table><tbody><tr><td>Mon");
    await expect(demo.getByRole("textbox", { name: "Reply" })).toContainText("Mon");
  });

  test("darkens the preview in dark mode and keeps the value the same", async ({ page }) => {
    const demo = await open(page, "dark");
    const frame = demo.locator("iframe.fa-rich-text-kept-frame");
    await expect(frame).toHaveAttribute("data-dark", "");
    await expect.poll(() => frame.evaluate((element) => getComputedStyle(element).filter)).toContain("invert(1)");
    await expect
      .poll(() => frame.evaluate((element: HTMLIFrameElement) => element.contentDocument!.documentElement.hasAttribute("data-dark")))
      .toBe(true);
    await expect(demo.getByTestId("rich-text-html-value")).not.toContainText("invert");
  });
});
