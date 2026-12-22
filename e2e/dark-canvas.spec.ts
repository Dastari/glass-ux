import { expect, test, type Page } from "@playwright/test";

/*
 * Appearance.darkCanvas: a true black page in dark mode, everywhere or only on phones, with
 * surfaces that stay distinct from it, and the theme-color tag that follows it (configureAppearance
 * themeColor, which the documentation site sets).
 */

const PALETTES = ["ocean", "graphite", "sunset", "moss", "rose", "slate"];
const PHONE = { width: 390, height: 800 };
const DESKTOP = { width: 1280, height: 800 };

async function open(page: Page, settings: Record<string, unknown>) {
  await page.addInitScript((value) => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify(value)), { style: "flat", palette: "ocean", ...settings });
  await page.goto("/components/button");
  await expect(page.locator(".gallery-document-sections")).toBeVisible({ timeout: 30_000 });
}

const canvas = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const themeColour = (page: Page) => page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content);
const BLACK = "rgb(0, 0, 0)";

test("black on phones follows the breakpoint, the mode and the status bar without a reload", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, { mode: "system", darkCanvas: "black-on-phones" });
  expect(await canvas(page)).toBe(BLACK);
  await expect.poll(() => themeColour(page)).toBe(BLACK);
  // The canvas utility covers the page: it is black too.
  await expect(page.locator("body")).toHaveCSS("background-color", BLACK);

  await page.setViewportSize(DESKTOP);
  await expect.poll(() => canvas(page)).not.toBe(BLACK);
  await expect.poll(async () => (await themeColour(page)) === (await canvas(page))).toBe(true);

  await page.setViewportSize(PHONE);
  await expect.poll(() => themeColour(page)).toBe(BLACK);
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => canvas(page)).not.toBe(BLACK);
  await expect.poll(async () => (await themeColour(page)) === (await canvas(page))).toBe(true);
});

for (const style of ["flat", "glass"]) {
  test(`on black, surfaces stay apart from the canvas and text keeps 4.5:1 (${style})`, async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, { mode: "dark", darkCanvas: "black", style, glass: "solid", background: "plain" });
    const found = await page.evaluate((palettes) => {
      const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      const probe = document.body.appendChild(document.createElement("div"));
      const luminance = (...roles: string[]) => {
        context.clearRect(0, 0, 1, 1);
        for (const role of roles) {
          probe.style.backgroundColor = `var(${role})`;
          context.fillStyle = getComputedStyle(probe).backgroundColor;
          context.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
          const scaled = value / 255;
          return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return palettes.map((palette) => {
        document.documentElement.dataset.palette = palette;
        const surfaces = ["--glass-fill-chrome", "--glass-fill-panel", "--glass-fill-overlay", "--glass-fill-control"];
        return {
          palette,
          canvas: luminance("--canvas"),
          steps: surfaces.map((role) => ratio(luminance(role), luminance("--canvas"))),
          text: surfaces.flatMap((role) => ["--fg", "--fg-muted", "--fg-subtle", "--accent-text"].map((text) => ratio(luminance(text), luminance(role)))),
          line: ratio(luminance("--canvas", "--line-strong"), luminance("--canvas")),
        };
      });
    }, PALETTES);
    for (const entry of found) {
      expect.soft(entry.canvas, entry.palette).toBe(0);
      expect.soft(Math.min(...entry.steps), `surfaces, ${entry.palette}`).toBeGreaterThan(1.15);
      expect.soft(Math.min(...entry.text), `text, ${entry.palette}`).toBeGreaterThanOrEqual(4.5);
      expect.soft(entry.line, `edge, ${entry.palette}`).toBeGreaterThan(1.3);
    }
  });
}

test("light mode, and a light island on a black page, are unchanged", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, { mode: "light" });
  const change = await page.evaluate(() => {
    const roles = ["--canvas", "--surface-1", "--surface-2", "--surface-3", "--inset-flat", "--line", "--line-strong", "--fg-subtle"];
    const island = document.body.appendChild(document.createElement("div"));
    island.dataset.mode = "light";
    const read = (element: Element) => roles.map((role) => getComputedStyle(element).getPropertyValue(role));
    const root = document.documentElement;
    const before = [read(root), read(island)];
    root.dataset.darkCanvas = "black";
    const after = [read(root), read(island)];
    root.dataset.mode = "dark";
    return { before, after, island: read(island) };
  });
  expect(change.after).toEqual(change.before);
  expect(change.island).toEqual(change.before[1]);
});
