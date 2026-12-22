// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_STORAGE_KEY,
  appearanceBootScript,
  appearanceConfig,
  applyAppearance,
  configureAppearance,
  defaultAppearance,
  isLocked,
  normalizeAppearance,
  syncThemeColor,
  type Appearance,
} from "./appearance.js";

function snapshot(root: HTMLElement) {
  return { data: { ...root.dataset }, style: root.getAttribute("style") ?? "" };
}

const cases: Array<Partial<Appearance> | null | string> = [
  { style: "flat", glass: "full", background: "silk", motion: "full" },
  { style: "flat", mode: "dark", palette: "rose", density: "compact" },
  { style: "invalid" as never },
  { style: "flat", floatingChrome: "glass" },
  { style: "flat", floatingChrome: "glass", glass: "reduced" },
  { style: "flat", floatingChrome: "glass", glass: "solid" },
  { style: "glass", floatingChrome: "glass" },
  { style: "flat", floatingChrome: "nope" as never, darkCanvas: "nope" as never },
  { mode: "dark", darkCanvas: "black" },
  { mode: "light", style: "flat", darkCanvas: "black-on-phones" },
  null,
  "not json",
  {
    mode: "dark",
    palette: "ocean",
    density: "compact",
    glass: "solid",
    motion: "reduced",
  },
  {
    mode: "light",
    radiusScale: 0,
    borderWidth: 1.5,
    uiScale: 1.125,
    accentHue: 300,
  },
  {
    mode: "system",
    palette: "nope" as never,
    radiusScale: 9,
    borderWidth: -1,
    accentHue: 25,
  },
  { fontSans: "geist", fontDisplay: "outfit", fontMono: "geist-mono" },
  { fontSans: "comic-sans", fontDisplay: "nope", fontMono: "nope" },
  { background: "contours" },
  { background: "invalid" as never },
  { background: "skyline", palette: "moss" },
  { accentColor: "#FF6A00", accentColor2: "#0af", canvasTint: "#2d6a4f" },
  { accentColor: "#ffe066", mode: "light" },
  { accentColor: "#111111", accentHue: 120 },
  { accentColor: "red", canvasTint: "#12345", accentHue: 200 },
  { canvasTint: "#c9a227", accentColor2: "#00ff00" },
  { background: "image", backgroundImage: "https://example.com/wall.jpg" },
  { background: "image", backgroundImage: "data:image/png;base64,iVBORw0KGgo=" },
  { background: "image", backgroundImage: 'javascript:alert(1)' },
  { background: "image", backgroundImage: '/pictures/a "quoted" name.webp' },
];

function runBoot(stored: Partial<Appearance> | null | string) {
  localStorage.clear();
  if (stored !== null) {
    localStorage.setItem(
      APPEARANCE_STORAGE_KEY,
      typeof stored === "string" ? stored : JSON.stringify(stored),
    );
  }
  const viaScript = document.createElement("html");
  Object.defineProperty(document, "documentElement", {
    value: viaScript,
    configurable: true,
  });
  new Function(appearanceBootScript())();
  return viaScript;
}

function runApply(stored: Partial<Appearance> | null | string) {
  let parsed: unknown = null;
  try {
    parsed = typeof stored === "string" ? JSON.parse(stored) : stored;
  } catch {
    parsed = null;
  }
  const viaApply = document.createElement("html");
  applyAppearance(viaApply, normalizeAppearance(parsed), true);
  return viaApply;
}

describe("appearance boot script", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("dark"),
    }));
  });
  afterEach(() => configureAppearance({}));

  it.each(cases)(
    "applies the same result as applyAppearance for %j",
    (stored) => {
      expect(snapshot(runBoot(stored))).toEqual(snapshot(runApply(stored)));
    },
  );

  it("honours project defaults and locks in both paths", () => {
    configureAppearance({
      defaults: { palette: "ocean", fontSans: "geist" },
      locked: { fontMono: "jetbrains-mono", density: "compact" },
    });
    const stored = {
      density: "comfortable",
      fontMono: "geist-mono",
      fontSans: "manrope",
    } as Partial<Appearance>;
    const boot = snapshot(runBoot(stored));
    expect(boot).toEqual(snapshot(runApply(stored)));
    expect(boot.data).toMatchObject({
      palette: "ocean",
      density: "compact",
      fontMono: "jetbrains-mono",
      fontSans: "manrope",
    });
    expect(snapshot(runBoot(null)).data).toMatchObject({ fontSans: "geist" });
  });

  it("applies the application's glass rendering in both paths", () => {
    expect(snapshot(runBoot(null)).data).not.toHaveProperty("glassRendering");
    configureAppearance({ glassRendering: "none" });
    const boot = snapshot(runBoot(null));
    expect(boot).toEqual(snapshot(runApply(null)));
    expect(boot.data).toMatchObject({ glassRendering: "none" });
    configureAppearance({ glassRendering: "nope" as never });
    expect(snapshot(runApply(null)).data).not.toHaveProperty("glassRendering");
  });

  it("stores blur as a preference over the site-wide default, before first paint, unless it is locked", () => {
    // A person's choice, restored by the boot script and by applyAppearance alike.
    const off = { glassRendering: "none" } as Partial<Appearance>;
    expect(snapshot(runBoot(off))).toEqual(snapshot(runApply(off)));
    expect(snapshot(runBoot(off)).data).toMatchObject({ glassRendering: "none" });
    expect(normalizeAppearance(off).glassRendering).toBe("none");
    // The site-wide default, in defaults or (as before) at the top level; the person's choice wins.
    configureAppearance({ defaults: { glassRendering: "none" } });
    expect(snapshot(runBoot(null)).data).toMatchObject({ glassRendering: "none" });
    expect(defaultAppearance().glassRendering).toBe("none");
    const on = { glassRendering: "live" } as Partial<Appearance>;
    expect(snapshot(runBoot(on)).data).not.toHaveProperty("glassRendering");
    expect(snapshot(runBoot(on))).toEqual(snapshot(runApply(on)));
    configureAppearance({ glassRendering: "none", defaults: { glassRendering: "live" } });
    expect(snapshot(runBoot(null)).data).not.toHaveProperty("glassRendering");
    // Locked: the site's value whatever the person stored.
    configureAppearance({ locked: { glassRendering: "none" } });
    expect(isLocked("glassRendering")).toBe(true);
    expect(snapshot(runBoot(on)).data).toMatchObject({ glassRendering: "none" });
    expect(snapshot(runBoot(on))).toEqual(snapshot(runApply(on)));
    expect(appearanceConfig().glassRendering).toBe("none");
  });

  it("Flat applies opaque still materials and restores the saved choices on return to Glass", () => {
    const saved = { glass: "reduced", motion: "full", background: "waves", palette: "moss" } as const;
    const appearance = normalizeAppearance({ ...saved, style: "flat" });
    expect(appearance).toMatchObject(saved);
    const root = document.createElement("html");
    applyAppearance(root, appearance, false);
    expect(root.dataset).toMatchObject({ style: "flat", glass: "solid", motion: "reduced", background: "plain", palette: "moss" });
    applyAppearance(root, { ...appearance, style: "glass" }, false);
    expect(root.dataset).toMatchObject({ style: "glass", ...saved });
  });

  it("applies glassVariant in both boot and apply paths and clears it in Flat or classic", () => {
    expect(snapshot(runBoot(null)).data).not.toHaveProperty("glassVariant");
    for (const glassVariant of ["optical", "bezel", "hybrid", "snell"] as const) {
      const stored = { glassVariant };
      expect(snapshot(runBoot(stored))).toEqual(snapshot(runApply(stored)));
      expect(snapshot(runBoot(stored)).data).toMatchObject({ glassVariant });
    }
    const flatHybrid = { style: "flat", glassVariant: "hybrid" } as Partial<Appearance>;
    expect(snapshot(runBoot(flatHybrid))).toEqual(snapshot(runApply(flatHybrid)));
    expect(snapshot(runBoot(flatHybrid)).data).not.toHaveProperty("glassVariant");
  });

  it("applies cornerShape independently of style and glassVariant in boot and apply paths", () => {
    expect(snapshot(runBoot(null)).data).not.toHaveProperty("cornerShape");
    for (const stored of [
      { cornerShape: "squircle" },
      { style: "flat", cornerShape: "squircle" },
      { glassVariant: "classic", cornerShape: "squircle" },
    ] as Array<Partial<Appearance>>) {
      expect(snapshot(runBoot(stored))).toEqual(snapshot(runApply(stored)));
      expect(snapshot(runBoot(stored)).data).toMatchObject({ cornerShape: "squircle" });
    }
    const round = { cornerShape: "round" } as Partial<Appearance>;
    expect(snapshot(runBoot(round))).toEqual(snapshot(runApply(round)));
    expect(snapshot(runBoot(round)).data).not.toHaveProperty("cornerShape");
  });
});

describe("floating chrome and the dark canvas", () => {
  afterEach(() => configureAppearance({}));
  const data = (appearance: Partial<Appearance>) => snapshot(runApply(appearance)).data;

  it("marks floating chrome only where Flat draws it as glass", () => {
    expect(data({ style: "flat", floatingChrome: "glass" })).toMatchObject({ glass: "solid", floatingChrome: "full" });
    expect(data({ style: "flat", floatingChrome: "glass", glass: "reduced" }).floatingChrome).toBe("reduced");
    expect(data({ style: "flat", floatingChrome: "glass", glass: "solid" })).not.toHaveProperty("floatingChrome");
    expect(data({ style: "flat" })).not.toHaveProperty("floatingChrome");
    expect(data({ style: "glass", floatingChrome: "glass" })).not.toHaveProperty("floatingChrome");
  });

  it("clears both attributes when the choices return to their defaults", () => {
    const root = document.createElement("html");
    applyAppearance(root, normalizeAppearance({ style: "flat", floatingChrome: "glass", darkCanvas: "black" }), true);
    expect(root.dataset.darkCanvas).toBe("black");
    applyAppearance(root, normalizeAppearance({}), true);
    expect(root.dataset).not.toHaveProperty("darkCanvas");
    expect(root.dataset).not.toHaveProperty("floatingChrome");
  });
});

describe("theme-color", () => {
  const media = (dark: boolean, phone: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("dark") ? dark : phone }));
  const tags = () => [...document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((tag) => tag.content);
  const boot = (stored: Partial<Appearance>) => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(stored));
    new Function(appearanceBootScript())();
  };
  beforeEach(() => {
    Reflect.deleteProperty(document, "documentElement"); // runBoot stands in another one
    localStorage.clear();
    document.head.innerHTML = '<meta name="theme-color" content="teal">';
    document.documentElement.style.backgroundColor = "";
  });
  afterEach(() => {
    configureAppearance({});
    document.head.innerHTML = "";
    document.documentElement.style.backgroundColor = "";
  });

  it("is left to the application by default", () => {
    media(true, true);
    boot({ darkCanvas: "black" });
    expect(tags()).toEqual(["teal"]);
  });

  it("is black at boot for a black canvas, before any stylesheet, and only below the breakpoint for phones", () => {
    configureAppearance({ themeColor: true });
    media(true, true);
    boot({ darkCanvas: "black-on-phones" });
    expect(tags()).toEqual(["rgb(0, 0, 0)", "teal"]);
    document.head.querySelector("[data-glass-ux-theme-color]")!.remove();
    media(true, false);
    boot({ darkCanvas: "black-on-phones" });
    expect(tags()).toEqual(["teal"]);
    media(false, true);
    boot({ darkCanvas: "black" });
    expect(tags()).toEqual(["teal"]);
  });

  it("follows the page's colour before the application's own tag, and is removed when off", () => {
    document.documentElement.style.backgroundColor = "rgb(1, 2, 3)";
    syncThemeColor();
    expect(tags()).toEqual(["rgb(1, 2, 3)", "teal"]);
    document.documentElement.style.backgroundColor = "rgb(4, 5, 6)";
    syncThemeColor();
    expect(tags()).toEqual(["rgb(4, 5, 6)", "teal"]);
    syncThemeColor(false);
    expect(tags()).toEqual(["teal"]);
  });
});
