import { expect, test, type Page } from "@playwright/test";

/*
 * Chrome that floats over content: Flat's glass option (floatingChrome), Button's glass variant
 * and the fallbacks they share with TabBar. Contrast is worked out from the computed fills over
 * pure black and pure white content, the worst a blurred backdrop can be.
 */

const PALETTES = ["ocean", "aurora", "emerald", "sunset", "graphite", "ruby", "lagoon", "indigo", "rose", "moss", "sand", "slate"];
const FRAME = "[data-testid=floating-controls]";
type Settings = Record<string, unknown>;

async function open(page: Page, settings: Settings) {
  await page.addInitScript((value) => localStorage.setItem("glass-ux.appearance.v1", JSON.stringify(value)), {
    mode: "light", palette: "ocean", glassVariant: "classic", background: "plain", ...settings,
  });
  await page.goto("/components/button");
  await expect(page.locator(`${FRAME} .fa-tabbar`)).toBeVisible({ timeout: 30_000 });
}

/** The fill and blur that paint a floating surface: on ::before where glass-chrome uses it. */
const material = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((element) => {
    const own = getComputedStyle(element);
    const before = getComputedStyle(element, "::before");
    const painted = before.content !== "none" && before.display !== "none" ? before : own;
    return { fill: painted.backgroundColor, blur: painted.backdropFilter, own: own.backdropFilter, edge: painted.borderTopColor, shadow: own.boxShadow };
  });
const TABBAR = `${FRAME} .fa-tabbar`;
const BACK = `${FRAME} .fa-btn[data-variant=glass]`;

/** An opaque colour has no alpha: composited over black and over white it is the same. */
const opaque = (page: Page, colour: string) =>
  page.evaluate((value) => {
    const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!;
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data[3] === 255;
  }, colour);

/** The lowest contrast of the tab labels and button icons over black and white content, per palette and mode. */
const contrasts = (page: Page, palettes: string[]) =>
  page.evaluate(async ({ palettes, frame }) => {
    const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
    const luminance = (...layers: string[]) => {
      context.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        context.fillStyle = layer;
        context.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const fill = (element: Element) => {
      const before = getComputedStyle(element, "::before");
      return before.content !== "none" && before.display !== "none" ? before.backgroundColor : getComputedStyle(element).backgroundColor;
    };
    const root = document.documentElement;
    const host = document.querySelector(frame)!;
    const off = document.createElement("style");
    off.textContent = "*, *::before, *::after { transition: none !important }";
    document.head.append(off);
    const worst: Array<{ palette: string; mode: string; content: string; label: number; active: number; icon: number }> = [];
    for (const palette of palettes)
      for (const mode of ["light", "dark"])
        for (const content of ["black", "white"]) {
          root.dataset.palette = palette;
          root.dataset.mode = mode;
          const bar = host.querySelector(".fa-tabbar")!;
          const glass = host.querySelector(".fa-btn[data-variant=glass]")!;
          const active = bar.querySelector(".fa-tabbar-item[data-active]")!;
          const rest = bar.querySelector(".fa-tabbar-item:not([data-active])")!;
          const soft = getComputedStyle(bar.querySelector(".fa-tabbar-indicator")!).backgroundColor;
          worst.push({
            palette, mode, content,
            label: ratio(luminance(getComputedStyle(rest).color), luminance(content, fill(bar))),
            active: ratio(luminance(getComputedStyle(active).color), luminance(content, fill(bar), soft)),
            icon: ratio(luminance(getComputedStyle(glass).color), luminance(content, fill(glass))),
          });
        }
    off.remove();
    return worst;
  }, { palettes, frame: FRAME });

test("Flat keeps floating chrome opaque unless the project asks for glass @responsive", async ({ page }) => {
  await open(page, { style: "flat" });
  for (const selector of [TABBAR, BACK]) {
    const flat = await material(page, selector);
    expect(flat.blur).toBe("none");
    expect(await opaque(page, flat.fill)).toBe(true);
  }
});

for (const mode of ["light", "dark"]) {
  test(`Flat with glass chrome: the tab bar and buttons match, and panels stay flat (${mode}) @responsive`, async ({ page }) => {
    await open(page, { style: "flat", floatingChrome: "glass", mode });
    const bar = await material(page, TABBAR);
    const button = await material(page, BACK);
    expect(bar.blur).toContain("blur(20px)");
    expect(await opaque(page, bar.fill)).toBe(false);
    expect(bar.shadow).not.toBe("none");
    expect(button).toEqual(bar);
    const others = await page.evaluate(() =>
      [...document.querySelectorAll("*")].flatMap((element) =>
        element.closest("[data-floating]") ? [] : [null, "::before", "::after"].filter((pseudo) => !["none", ""].includes(getComputedStyle(element, pseudo).backdropFilter)),
      ),
    );
    expect(others).toEqual([]);
  });
}

test("text and icons on Flat's glass chrome meet AA over black and white content", async ({ page }) => {
  await open(page, { style: "flat", floatingChrome: "glass" });
  for (const canvas of [null, "black"]) {
    await page.evaluate((value) => {
      if (value) document.documentElement.dataset.darkCanvas = value;
    }, canvas);
    for (const entry of await contrasts(page, PALETTES)) {
      const name = `${entry.palette} ${entry.mode} over ${entry.content}`;
      expect.soft(entry.label, `label, ${name}`).toBeGreaterThanOrEqual(4.5);
      expect.soft(entry.active, `active label, ${name}`).toBeGreaterThanOrEqual(4.5);
      expect.soft(entry.icon, `button, ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

for (const variant of ["classic", "optical", "hybrid"]) {
  test(`a glass button's icon reads at 3:1 over black and white content (${variant})`, async ({ page }) => {
    await open(page, { glassVariant: variant });
    // The optical variants paint the fill as a gradient layer: read the token it is made from.
    await page.addStyleTag({ content: `${BACK}::before, ${TABBAR}::before { background-color: var(--_fill) !important }` });
    for (const entry of await contrasts(page, PALETTES))
      expect.soft(entry.icon, `${entry.palette} ${entry.mode} over ${entry.content}`).toBeGreaterThanOrEqual(3);
  });
}

test("increased contrast, reduced transparency, no blur and Solid restore the opaque fill", async ({ page }) => {
  await open(page, { style: "flat", floatingChrome: "glass" });
  const cdp = await page.context().newCDPSession(page);
  const solid = async (why: string) => {
    for (const selector of [TABBAR, BACK]) {
      const now = await material(page, selector);
      expect.soft(now.blur, why).toBe("none");
      expect.soft(now.own, why).toBe("none");
      await expect.soft.poll(async () => opaque(page, (await material(page, selector)).fill), { message: why }).toBe(true);
    }
  };
  for (const feature of [{ name: "prefers-contrast", value: "more" }, { name: "prefers-reduced-transparency", value: "reduce" }]) {
    for (const style of ["flat", "glass"]) {
      await page.evaluate((value) => {
        document.documentElement.dataset.style = value;
        document.documentElement.dataset.glass = value === "flat" ? "solid" : "full";
        if (value === "flat") document.documentElement.dataset.floatingChrome = "full";
        else delete document.documentElement.dataset.floatingChrome;
      }, style);
      await cdp.send("Emulation.setEmulatedMedia", { features: [feature] });
      await solid(`${feature.name} in ${style}`);
    }
  }
  await cdp.send("Emulation.setEmulatedMedia", { features: [] });
  await page.evaluate(() => {
    const root = document.documentElement;
    Object.assign(root.dataset, { style: "flat", glass: "solid", floatingChrome: "full", glassRendering: "none" });
  });
  await solid("no blur");
});

test("nothing inside floating chrome blurs again", async ({ page }) => {
  await open(page, { style: "flat", floatingChrome: "glass" });
  await page.locator(TABBAR).evaluate((bar) => {
    bar.insertAdjacentHTML("beforeend", '<div class="glass-overlay" id="inner-overlay"></div><div class="glass-chrome" data-floating id="inner-chrome"></div>');
  });
  for (const id of ["#inner-overlay", "#inner-chrome"]) {
    const inner = await material(page, id);
    expect(inner.blur, id).toBe("none");
    expect(await opaque(page, inner.fill), id).toBe(true);
  }
  // In Glass, a glass button inside a blurred panel takes an opaque fill.
  await page.evaluate(() => {
    const root = document.documentElement;
    Object.assign(root.dataset, { style: "glass", glass: "full" });
    delete root.dataset.floatingChrome;
    const panel = document.createElement("div");
    panel.className = "glass-panel";
    panel.id = "panel";
    panel.append(document.querySelector("[data-testid=floating-controls] .fa-btn")!.cloneNode(true));
    document.body.append(panel);
  });
  const nested = await material(page, "#panel > .fa-btn");
  expect(nested.blur).toBe("none");
  expect(await opaque(page, nested.fill)).toBe(true);
});

test("a glass button is a full target on touch, opens its menu and keeps its material when disabled @responsive", async ({ page }, info) => {
  await open(page, { style: "flat", floatingChrome: "glass" });
  const trigger = page.locator(FRAME).getByRole("button", { name: "Photo options" });
  const box = (await trigger.boundingBox())!;
  expect(Math.abs(box.width - box.height)).toBeLessThan(0.5);
  if (info.project.name === "phone") expect(box.width).toBeGreaterThanOrEqual(44);
  await trigger.click();
  await expect(page.getByRole("menuitem", { name: "Sort by date" })).toBeVisible();
  await expect(trigger).toHaveAttribute("data-popup-open", "");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("button", { name: "Search (disabled)" })).toHaveCSS("opacity", "1");
});

test("forced colours give glass buttons a system boundary", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, { style: "flat", floatingChrome: "glass" });
  const back = await material(page, BACK);
  expect(back.blur).toBe("none");
  expect(await opaque(page, back.fill)).toBe(true);
  expect(await opaque(page, back.edge)).toBe(true);
});
