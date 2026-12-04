import { expect, test, type Page } from "@playwright/test";

/** The header switch on desktop; the Visual style choice in the Appearance sheet on phones. */
async function chooseStyle(page: Page, style: "Flat" | "Glass") {
  const header = page.locator(".docs-style-switch").filter({ visible: true });
  if (await header.count()) {
    await header.getByRole("button", { name: style, exact: true }).click();
    return;
  }
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page
    .getByRole("group", { name: "Visual style", exact: true })
    .getByRole("button", { name: style, exact: true })
    .click();
  await page.keyboard.press("Escape");
}

for (const mode of ["light", "dark"] as const) {
  test(`Flat keeps palette, geometry and project state across comparisons (${mode}) @responsive`, async ({ page }, info) => {
    await page.addInitScript((mode) => {
      if (localStorage.getItem("glass-ux.appearance.v1")) return;
      localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({
        mode, style: "flat",
        palette: mode === "light" ? "ocean" : "rose",
        density: mode === "light" ? "comfortable" : "compact",
        glass: "full", background: "waves", motion: "full",
        uiScale: mode === "light" ? 1 : 1.125,
        radiusScale: 1, borderWidth: 1.5,
      }));
    }, mode);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-style", "flat");
    const studio = page.getByTestId("studio-workspace");
    const primary = studio.getByRole("button", { name: "New project", exact: true });
    await expect(primary).toBeVisible();
    expect(await primary.evaluate((el) => ({ image: getComputedStyle(el).backgroundImage, shadow: getComputedStyle(el).boxShadow }))).toEqual({ image: "none", shadow: "none" });
    const panel = studio.locator(".fa-panel").first();
    const geometry = await panel.evaluate((el) => {
      const style = getComputedStyle(el);
      const body = el.querySelector(".fa-panel-body");
      return { blur: style.backdropFilter, radius: parseFloat(style.borderRadius), border: parseFloat(style.borderTopWidth), inset: body ? parseFloat(getComputedStyle(body).paddingInlineStart) : null };
    });
    expect(geometry.blur).toBe("none");
    expect(geometry.radius).toBeCloseTo(mode === "light" ? 10 : 11.25, 1);
    expect(geometry.border).toBeGreaterThan(0);
    if (geometry.inset !== null) expect(geometry.inset).toBeCloseTo(mode === "light" ? 20 : 18, 1);

    await studio.getByRole("button", { name: "Projects", exact: true }).click();
    const table = studio.locator(".fa-dt");
    await expect(table).toBeVisible();
    await table.evaluate((el) => el.setAttribute("data-comparison-state", "retained"));
    await chooseStyle(page, "Glass");
    await expect(page.locator("html")).toHaveAttribute("data-glass", "full");
    await expect(page.locator("html")).toHaveAttribute("data-background", "waves");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    await chooseStyle(page, "Flat");
    await expect(table).toHaveAttribute("data-comparison-state", "retained");
    await expect(page.locator("html")).toHaveAttribute("data-glass", "solid");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await expect(page.locator("html")).toHaveAttribute("data-palette", mode === "light" ? "ocean" : "rose");
    expect(await page.locator(".docs-content").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await primary.click();
    const dialog = page.getByRole("dialog", { name: "New project", exact: true });
    await expect(dialog).toBeVisible();
    const name = dialog.getByRole("textbox", { name: "Project name", exact: true });
    await name.focus();
    expect(await name.evaluate((el) => getComputedStyle(el.closest(".fa-control")!).outlineStyle)).toBe("solid");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(primary).toBeFocused();
    await page.screenshot({ path: info.outputPath(`flat-${mode}.png`), fullPage: true });
    await chooseStyle(page, "Glass");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-style", "glass");
    await chooseStyle(page, "Flat");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-style", "flat");
  });
}

test("Flat canvas is a neutral off-white in light and the darker colour in dark, across every palette and mode island @responsive", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("studio-workspace")).toBeVisible();
  const colours = await page.evaluate((palettes) => {
    const root = document.documentElement;
    const probe = document.createElement("div");
    probe.style.backgroundColor = "var(--canvas)";
    document.body.append(probe);
    const results = [];
    for (const palette of palettes) {
      root.dataset.palette = palette;
      for (const mode of ["light", "dark"]) {
        root.dataset.mode = mode;
        for (const style of ["flat", "glass"]) {
          root.dataset.style = style;
          const colour = getComputedStyle(probe).backgroundColor;
          const hue = Number(getComputedStyle(root).getPropertyValue("--neutral-h"));
          const neutralC = Number(getComputedStyle(root).getPropertyValue("--neutral-c"));
          const island = document.createElement("div");
          island.dataset.mode = mode === "dark" ? "light" : "dark";
          island.dataset.palette = palette;
          island.style.backgroundColor = "var(--canvas)";
          probe.append(island);
          results.push({ palette, mode, style, colour, hue, neutralC, island: getComputedStyle(island).backgroundColor });
          island.remove();
        }
      }
    }
    probe.remove();
    return results;
  }, ["ocean", "aurora", "emerald", "sunset", "graphite", "ruby", "lagoon", "indigo", "rose", "moss", "sand", "slate"]);
  const parseOklch = (value: string) => {
    const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] as const : null;
  };
  for (const { palette, mode, style, colour, hue, neutralC, island } of colours) {
    const check = (actual: string, dark: boolean, label: string) => {
      const parsed = parseOklch(actual);
      expect(parsed, `${label}: ${actual}`).not.toBeNull();
      const [l, c, h] = parsed!;
      if (!dark && style === "flat") {
        expect(l, label).toBeCloseTo(0.986, 3);
        expect(c, label).toBe(0);
        return;
      }
      const expectedL = dark ? (style === "flat" ? 0.18 : 0.17) : 0.94;
      const expectedC = dark ? Math.min(0.022, neutralC * 1.5) : Math.min(0.016, neutralC);
      expect(l, label).toBeCloseTo(expectedL, 3);
      expect(c, label).toBeCloseTo(expectedC, 4);
      expect(h, label).toBeCloseTo(hue, 1);
    };
    check(colour, mode === "dark", `${palette} ${mode} ${style}`);
    check(island, mode !== "dark", `${palette} ${mode} ${style} inverted island`);
  }
});

test("Flat light uses an achromatic Neutral Recessed surface ladder across tinted palettes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("studio-workspace")).toBeVisible();
  const rows = await page.evaluate((palettes) => {
    const root = document.documentElement;
    root.dataset.style = "flat";
    root.dataset.mode = "light";
    const read = (el: HTMLElement, token: string) => {
      el.style.backgroundColor = `var(${token})`;
      return getComputedStyle(el).backgroundColor;
    };
    const probe = document.createElement("div");
    document.body.append(probe);
    const out = [];
    for (const palette of palettes) {
      root.dataset.palette = palette;
      const darkIsland = document.createElement("div");
      darkIsland.dataset.mode = "dark";
      darkIsland.dataset.palette = palette;
      probe.append(darkIsland);
      out.push({
        palette,
        chrome: read(probe, "--glass-fill-chrome"),
        canvas: read(probe, "--canvas"),
        panel: read(probe, "--glass-fill-panel"),
        inset: read(probe, "--glass-fill-inset"),
        darkIslandPanel: read(darkIsland, "--glass-fill-panel"),
      });
      darkIsland.remove();
    }
    probe.remove();
    return out;
  }, ["rose", "ruby", "ocean", "graphite"]);
  const parseOklch = (value: string) => {
    const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] as const : null;
  };
  for (const row of rows) {
    const chrome = parseOklch(row.chrome)!;
    const canvas = parseOklch(row.canvas)!;
    const panel = parseOklch(row.panel)!;
    const inset = parseOklch(row.inset)!;
    const darkIsland = parseOklch(row.darkIslandPanel)!;
    // Recessed neutral sidebar (0.962) < canvas (0.986) < crisp white panel (1.0), all zero chroma.
    expect(chrome[0], `${row.palette} chrome L`).toBeCloseTo(0.962, 3);
    expect(canvas[0], `${row.palette} canvas L`).toBeCloseTo(0.986, 3);
    expect(panel[0], `${row.palette} panel L`).toBeCloseTo(1, 3);
    expect(inset[0], `${row.palette} inset L`).toBeCloseTo(0.965, 3);
    expect(chrome[1], `${row.palette} chrome C`).toBe(0);
    expect(canvas[1], `${row.palette} canvas C`).toBe(0);
    expect(panel[1], `${row.palette} panel C`).toBe(0);
    expect(inset[1], `${row.palette} inset C`).toBe(0);
    // Dark islands inside Flat Light keep dark surfaces.
    expect(darkIsland[0], `${row.palette} dark island L`).toBeCloseTo(0.225, 3);
  }
});

test("Achromatic canvasTint (#ffffff) keeps dark mode neutral grey instead of turning brown", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({
      mode: "dark",
      style: "flat",
      palette: "rose",
      canvasTint: "#ffffff",
      motion: "reduced",
    }));
  });
  await page.goto("/");
  await expect(page.getByTestId("studio-workspace")).toBeVisible();
  const state = await page.evaluate(() => {
    const root = document.documentElement;
    const probe = document.createElement("div");
    document.body.append(probe);
    const read = (token: string) => {
      probe.style.backgroundColor = `var(${token})`;
      return getComputedStyle(probe).backgroundColor;
    };
    const flat = {
      neutralH: getComputedStyle(root).getPropertyValue("--neutral-h").trim(),
      neutralC: getComputedStyle(root).getPropertyValue("--neutral-c").trim(),
      canvas: read("--canvas"),
      chrome: read("--glass-fill-chrome"),
      panel: read("--glass-fill-panel"),
      overlay: read("--glass-fill-overlay"),
    };
    root.dataset.style = "glass";
    const glass = {
      canvas: read("--canvas"),
      surface1: read("--surface-1"),
      surface2: read("--surface-2"),
    };
    probe.remove();
    return { flat, glass };
  });
  const chromaOf = (value: string) => {
    const m = /^oklch\(\s*[\d.]+\s+([\d.]+)/.exec(value);
    return m ? Number(m[1]) : Number.NaN;
  };
  expect(state.flat.neutralH).toBe("0");
  expect(state.flat.neutralC).toBe("0");
  expect(chromaOf(state.flat.canvas)).toBe(0);
  expect(chromaOf(state.flat.chrome)).toBe(0);
  expect(chromaOf(state.flat.panel)).toBe(0);
  expect(chromaOf(state.flat.overlay)).toBe(0);
  expect(chromaOf(state.glass.canvas)).toBe(0);
  expect(chromaOf(state.glass.surface1)).toBe(0);
  expect(chromaOf(state.glass.surface2)).toBe(0);
});

test("An application sets its own Flat canvas for each mode, which mode islands follow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("studio-workspace")).toBeVisible();
  const colours = await page.evaluate(() => {
    const root = document.documentElement;
    const host = document.createElement("style");
    host.textContent = ":root { --canvas-flat-light: rgb(250, 248, 240); --canvas-flat-dark: rgb(20, 24, 32); }";
    document.head.append(host);
    root.dataset.style = "flat";
    root.dataset.palette = "ocean";
    const probe = document.createElement("div");
    probe.style.backgroundColor = "var(--canvas)";
    document.body.append(probe);
    const island = document.createElement("div");
    island.style.backgroundColor = "var(--canvas)";
    probe.append(island);
    const read = (mode: string) => {
      root.dataset.mode = mode;
      island.dataset.mode = mode === "dark" ? "light" : "dark";
      return { page: getComputedStyle(probe).backgroundColor, island: getComputedStyle(island).backgroundColor };
    };
    const result = { light: read("light"), dark: read("dark") };
    root.dataset.style = "glass";
    const glass = getComputedStyle(probe).backgroundColor;
    probe.remove();
    host.remove();
    return { ...result, glass };
  });
  expect(colours.light).toEqual({ page: "rgb(250, 248, 240)", island: "rgb(20, 24, 32)" });
  expect(colours.dark).toEqual({ page: "rgb(20, 24, 32)", island: "rgb(250, 248, 240)" });
  // Glass keeps its own canvas.
  expect(colours.glass).not.toBe("rgb(20, 24, 32)");
});
