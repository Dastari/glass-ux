/**
 * Appearance preferences: the runtime side of the token knobs.
 *
 * Preferences are applied to <html> as data attributes (mode, palette, density, glass,
 * motion, font roles) and inline custom properties (radius scale, border width, UI scale,
 * custom accent). The same logic runs as a blocking inline script before first paint, so
 * the first frame is already in the right theme and font.
 *
 * A project configures its defaults and can lock any knob (`configureAppearance`). A
 * locked knob always takes the project's value: stored user preferences cannot change it,
 * and the Appearance UI shows it as fixed.
 */
import { FONT_DEFAULTS, FONT_OPTIONS, FONT_PRELOAD } from "./fonts.js";
import { PHONE_QUERY } from "../breakpoints.js";
import { BOOT_CUSTOM_COLOUR, CUSTOM_COLOUR_VARS, customColourVars, normalizeHex } from "./custom-colour.js";

/** Colour modes a person can choose; `system` follows the operating system's light or dark setting. */
export const MODES = ["system", "light", "dark"] as const;
/** Palette ids the appearance controls offer and stored preferences accept; `definePalette` appends application palettes. */
export const PALETTES: string[] = [
  "ocean",
  "aurora",
  "emerald",
  "sunset",
  "graphite",
  "ruby",
  "lagoon",
  "indigo",
  "rose",
  "moss",
  "sand",
  "slate",
];
/** Spacing densities: `comfortable` (the default) or `compact`. */
export const DENSITIES = ["comfortable", "compact"] as const;
/** Material transparency levels, from translucent glass (`full`) to opaque (`solid`); labels are in GLASS_LABELS. */
export const GLASS_LEVELS = ["full", "reduced", "solid"] as const;
/** Visual treatments: the original glass materials or opaque, undecorated flat surfaces. */
export const VISUAL_STYLES = ["glass", "flat"] as const;
/**
 * How every glass surface blurs, for the whole application: `live` blurs with `backdrop-filter`;
 * `none` draws no blur at all, which keeps scrolling smooth on screens with many panels. Without
 * blur, Glass takes Frosted's fills so text stays readable over the canvas.
 */
export const GLASS_RENDERINGS = ["live", "none"] as const;
/**
 * Glass optical treatment for translucent surfaces:
 * - `classic`: original glass-ux material (flat top/bottom rims, 22px blur)
 * - `optical`: pure-CSS Liquid Optics (conic Fresnel rim, meniscus depth, clearer vibrancy)
 * - `bezel`: pure-CSS Split-Bezel (optical core + 8px luminous perimeter bezel ring)
 * - `hybrid`: two-tier Liquid Glass (Snell SVG refraction on floating chrome/overlays + Pure-CSS Liquid Optics on reading panels)
 * - `snell`: full Snell SVG displacement + RGB chromatic dispersion on all glass layers (Chromium; falls back to `optical` elsewhere)
 */
export const GLASS_VARIANTS = ["classic", "optical", "bezel", "hybrid", "snell"] as const;
/**
 * Corner curvature for finite-radius surfaces and controls:
 * - `round`: standard circular corner arcs
 * - `squircle`: continuous superellipse curvature (`superellipse(1.5)`) with compensated radius so corners keep the same visual softness as `round`
 */
export const CORNER_SHAPES = ["round", "squircle"] as const;
/**
 * How Flat draws chrome that floats over scrolling content (`TabBar`, `Button variant="glass"`,
 * `Surface floating`): `match` keeps it flat and opaque; `glass` makes it translucent and blurred.
 */
export const FLOATING_CHROMES = ["match", "glass"] as const;
/** Dark mode's canvas: the palette's dark grey, true black, or black only below the shell's phone breakpoint (48rem). */
export const DARK_CANVASES = ["default", "black", "black-on-phones"] as const;
/** Motion preferences; `system` follows the operating system's reduced-motion setting. */
export const MOTION_LEVELS = ["system", "full", "reduced"] as const;
/** The library's canvas styles: colour fields, then artwork (digital, then scenes), then plain and a picture. */
export const BUILT_IN_BACKGROUNDS = [
  "silk",
  "mesh",
  "currents",
  "waves",
  "contours",
  "facets",
  "grid",
  "pixels",
  "circuit",
  "network",
  "skyline",
  "harbour",
  "forest",
  "hills",
  "garden",
  "plain",
  "image",
] as const;
/**
 * Canvas treatment used by the `canvas-ambient` and `canvas-background` utilities: a built-in
 * style, or one an application registers with `defineBackground`. `image` shows
 * `Appearance.backgroundImage`.
 */
export type BackgroundStyle = (typeof BUILT_IN_BACKGROUNDS)[number] | (string & {});
/** Background ids the appearance controls offer and stored preferences accept; `defineBackground` appends application backgrounds. */
export const BACKGROUNDS: BackgroundStyle[] = [...BUILT_IN_BACKGROUNDS];
/** Informational labels shared by appearance controls. */
export const BACKGROUND_LABELS: Record<BackgroundStyle, string> = {
  silk: "Silk",
  mesh: "Mesh",
  currents: "Currents",
  waves: "Waves",
  contours: "Contours",
  facets: "Facets",
  grid: "Grid",
  pixels: "Pixels",
  circuit: "Circuit",
  network: "Network",
  skyline: "Skyline",
  harbour: "Harbour",
  forest: "Forest",
  hills: "Hills",
  garden: "Garden",
  plain: "Plain",
  image: "Picture",
};

export type Mode = (typeof MODES)[number];
export type Palette = (typeof PALETTES)[number];
export type Density = (typeof DENSITIES)[number];
export type GlassLevel = (typeof GLASS_LEVELS)[number];
/** The component treatment, independent of palette, mode and density. */
export type VisualStyle = (typeof VISUAL_STYLES)[number];
export type GlassRendering = (typeof GLASS_RENDERINGS)[number];
export type GlassVariant = (typeof GLASS_VARIANTS)[number];
export type CornerShape = (typeof CORNER_SHAPES)[number];
export type FloatingChrome = (typeof FLOATING_CHROMES)[number];
export type DarkCanvas = (typeof DARK_CANVASES)[number];
export type MotionLevel = (typeof MOTION_LEVELS)[number];

/** Accepted font ids per role, from FONT_OPTIONS; `display` also accepts "match" (use the interface face). */
export const FONT_IDS = {
  sans: FONT_OPTIONS.sans.map((option) => option.id) as string[],
  display: [
    "match",
    ...FONT_OPTIONS.display.map((option) => option.id),
  ] as string[],
  mono: FONT_OPTIONS.mono.map((option) => option.id) as string[],
};

export interface Appearance {
  /** Component treatment. Flat uses opaque surfaces, a plain canvas and still motion; the stored glass, background and motion choices return when switching back. Default: glass. */
  style?: VisualStyle;
  /**
   * How glass surfaces blur: `live` (default), or `none`, which draws them with Frosted's fills
   * and no blur and is lighter on slower devices. A person's preference like the others: set the
   * site-wide default with `configureAppearance({ defaults })` and fix it with `locked`. Flat
   * draws no glass, so it has no effect there.
   */
  glassRendering?: GlassRendering;
  /** Glass optical treatment (`classic`, `optical`, `bezel`, `hybrid`, or `snell`). Default: `classic`. */
  glassVariant?: GlassVariant;
  /** Corner curvature (`round` or `squircle`). Independent of glass rendering and visual style. Default: `round`. */
  cornerShape?: CornerShape;
  /**
   * Flat only: `glass` gives surfaces that float over scrolling content (`TabBar`,
   * `Button variant="glass"`, `Surface floating`) a translucent, blurred fill, a hairline edge and
   * a soft shadow, while panels, cards and controls stay flat. `glass: "reduced"` raises the fill;
   * `glass: "solid"`, `glassRendering: "none"`, reduced transparency, increased contrast, forced
   * colours and browsers without `backdrop-filter` keep it opaque. Default: `match`.
   */
  floatingChrome?: FloatingChrome;
  /**
   * Dark mode's canvas: `black` is true black with neutral surfaces, lines and wells tuned for it;
   * `black-on-phones` applies it only below the shell's phone breakpoint (48rem). Light mode is
   * unchanged. In the Glass style the `background` artwork still paints over the canvas; use
   * `plain` for an entirely black page. Default: `default`.
   */
  darkCanvas?: DarkCanvas;
  /** Active display or interaction mode. */
  mode: Mode;
  palette: Palette;
  density: Density;
  glass: GlassLevel;
  motion: MotionLevel;
  /** Palette-aware canvas style. Defaults to "silk". Mount `canvas-silk` for Silk's line overlay. */
  background?: BackgroundStyle;
  /** 0 – 1.5; multiplies every radius except pills. */
  radiusScale: number;
  /** 0.5 – 2 px hairline. */
  borderWidth: number;
  /** 0.875 – 1.25; scales type, spacing and controls together. */
  uiScale: number;
  /** Optional custom accent hue (0–360) layered over the palette. Ignored while `accentColor` is set. */
  accentHue: number | null;
  /**
   * Optional custom accent colour (`#rrggbb`) layered over the palette. Its lightness is
   * adjusted until text on it and accent text meet contrast (customColourVars).
   */
  accentColor?: string | null;
  /** Optional second accent colour (`#rrggbb`); only its hue is used, and only with `accentColor`. */
  accentColor2?: string | null;
  /** Optional canvas tint (`#rrggbb`): its hue tints the neutral greys and the canvas's colour fields. */
  canvasTint?: string | null;
  /**
   * The picture the `image` background shows: an `https:` or `http:` URL, a same-site path,
   * a `blob:` URL, or an image data URL (see `prepareBackgroundImage`).
   */
  backgroundImage?: string | null;
  /** Interface face (FONT_OPTIONS.sans). */
  fontSans: string;
  /** Display face for display and headline text, or "match" to use the interface face. */
  fontDisplay: string;
  /** Code, identifiers and addresses (FONT_OPTIONS.mono). */
  fontMono: string;
}

/** The library's built-in appearance, before project defaults, locks or stored preferences apply. */
export const BASE_APPEARANCE: Appearance = {
  style: "glass",
  glassRendering: "live",
  glassVariant: "classic",
  cornerShape: "round",
  floatingChrome: "match",
  darkCanvas: "default",
  mode: "system",
  palette: "graphite",
  density: "comfortable",
  glass: "full",
  motion: "system",
  background: "silk",
  radiusScale: 1,
  borderWidth: 1,
  uiScale: 1,
  accentHue: null,
  accentColor: null,
  accentColor2: null,
  canvasTint: null,
  backgroundImage: null,
  fontSans: FONT_DEFAULTS.sans,
  fontDisplay: FONT_DEFAULTS.display,
  fontMono: FONT_DEFAULTS.mono,
};

export interface AppearanceConfig {
  /** Namespace for stored preferences. Default: glass-ux.appearance.v1. */
  storageKey?: string;
  /** The project's starting values (users may change them unless locked). */
  defaults?: Partial<Appearance>;
  /** Knobs fixed by the project; user preferences never override them. */
  locked?: Partial<Appearance>;
  /**
   * The site-wide default for blur, the same as `defaults.glassRendering` (which wins when both
   * are set). People may change it unless `locked` fixes it. Default: live.
   * @deprecated Use `defaults.glassRendering`, or `locked.glassRendering` to fix it.
   */
  glassRendering?: GlassRendering;
  /** Glass optical treatment (`classic`, `optical`, `bezel`, `hybrid`, or `snell`). Default: `classic`. */
  glassVariant?: GlassVariant;
  /** Corner curvature (`round` or `squircle`). Independent of glass rendering and visual style. Default: `round`. */
  cornerShape?: CornerShape;
  /**
   * Keep the browser's `theme-color` (the status bar on phones) the colour of the page: the boot
   * script and `AppearanceProvider` add their own `<meta name="theme-color">` before any in the
   * document and follow the resolved mode, palette and canvas. Default: false.
   */
  themeColor?: boolean;
}

let config: {
  defaults: Partial<Appearance>;
  locked: Partial<Appearance>;
  glassRendering: GlassRendering;
  themeColor: boolean;
} = {
  defaults: {},
  locked: {},
  glassRendering: "live",
  themeColor: false,
};

/** Set the project's appearance defaults and locks. Call once at module scope (server and client). */
export function configureAppearance(next: AppearanceConfig) {
  const defaults = { ...next.defaults };
  // The top-level setting from before blur was a preference: the site-wide default.
  if (defaults.glassRendering === undefined && next.glassRendering !== undefined)
    defaults.glassRendering = pick(next.glassRendering, GLASS_RENDERINGS, "live");
  const locked = next.locked ?? {};
  config = {
    defaults,
    locked,
    glassRendering: pick(locked.glassRendering ?? defaults.glassRendering, GLASS_RENDERINGS, "live"),
    themeColor: next.themeColor === true,
  };
  APPEARANCE_STORAGE_KEY = next.storageKey ?? "glass-ux.appearance.v1";
}

/**
 * The project's current defaults, locks and glass rendering, as last set by `configureAppearance`
 * (empty and live until then). `glassRendering` is the site-wide default (or the locked value); a
 * person's own choice is `useAppearance().appearance.glassRendering`.
 */
export function appearanceConfig() {
  return config;
}

/** The appearance with no stored preferences: the built-in values, then the project's defaults, then its locks. Reset returns to this. */
export function defaultAppearance(): Appearance {
  return { ...BASE_APPEARANCE, ...config.defaults, ...config.locked };
}

/** Whether the project has fixed this knob with `configureAppearance({ locked })`, so preferences cannot change it. */
export function isLocked(key: keyof Appearance) {
  return key in config.locked;
}

/** The localStorage key preferences are stored under: `glass-ux.appearance.v1` unless `configureAppearance` sets `storageKey`. */
export let APPEARANCE_STORAGE_KEY = "glass-ux.appearance.v1";

/** Display names for each palette id, as appearance controls show them; `definePalette` adds application palettes. */
export const PALETTE_LABELS: Record<Palette, string> = {
  ocean: "Ocean",
  aurora: "Aurora",
  emerald: "Emerald",
  sunset: "Sunset",
  graphite: "Graphite",
  ruby: "Ruby",
  lagoon: "Lagoon",
  indigo: "Indigo",
  rose: "Rose",
  moss: "Moss",
  sand: "Sand",
  slate: "Slate",
};

/** The transparency levels' names, as every appearance control shows them. */
export const GLASS_LABELS: Record<GlassLevel, string> = {
  full: "Glass",
  reduced: "Frosted",
  solid: "Solid",
};

/** Display names for each glass optical treatment. */
export const GLASS_VARIANT_LABELS: Record<GlassVariant, string> = {
  classic: "Classic",
  optical: "Liquid Optical",
  bezel: "Liquid Bezel",
  hybrid: "Liquid Hybrid",
  snell: "Liquid Snell",
};

/** Display names for each corner curvature option. */
export const CORNER_SHAPE_LABELS: Record<CornerShape, string> = {
  round: "Round",
  squircle: "Squircle",
};

/** The accepted range of each numeric knob, as `[minimum, maximum]`. */
export const APPEARANCE_RANGES = {
  radiusScale: [0, 1.5],
  borderWidth: [0.5, 2],
  uiScale: [0.875, 1.25],
  accentHue: [0, 360],
} as const;

const clamp = (value: unknown, [min, max]: readonly [number, number], fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

const pick = <T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T,
): T => (options.includes(value as T) ? (value as T) : fallback);

/** The longest picture URL kept, in characters; a larger data URL would not fit in storage anyway. */
const MAX_IMAGE_URL = 4_000_000;
/** Picture URLs the `image` background accepts: web and same-site addresses, blobs and image data. */
const IMAGE_URL = /^(https?:\/\/|\/(?!\/)|\.{1,2}\/|blob:|data:image\/(png|jpe?g|webp|avif|gif);base64,|data:image\/svg\+xml[;,])/i;

/** A picture URL the `image` background may show, or null (see `Appearance.backgroundImage`). */
export function normalizeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  return url.length > 0 && url.length <= MAX_IMAGE_URL && IMAGE_URL.test(url) ? url : null;
}

/**
 * Read any value (typically parsed stored preferences) as a complete Appearance: unknown
 * options fall back to the project defaults, numbers are clamped to their ranges and
 * locked knobs always take the project's values.
 */
export function normalizeAppearance(input: unknown): Appearance {
  const raw = (
    typeof input === "object" && input !== null ? input : {}
  ) as Partial<Record<keyof Appearance, unknown>>;
  const d = { ...BASE_APPEARANCE, ...config.defaults };
  const value: Appearance = {
    style: pick(raw.style, VISUAL_STYLES, d.style ?? "glass"),
    glassRendering: pick(raw.glassRendering, GLASS_RENDERINGS, pick(d.glassRendering, GLASS_RENDERINGS, "live")),
    glassVariant: pick(raw.glassVariant, GLASS_VARIANTS, d.glassVariant ?? "classic"),
    cornerShape: pick(raw.cornerShape, CORNER_SHAPES, d.cornerShape ?? "round"),
    floatingChrome: pick(raw.floatingChrome, FLOATING_CHROMES, d.floatingChrome ?? "match"),
    darkCanvas: pick(raw.darkCanvas, DARK_CANVASES, d.darkCanvas ?? "default"),
    mode: pick(raw.mode, MODES, d.mode),
    palette: pick(raw.palette, PALETTES, d.palette),
    density: pick(raw.density, DENSITIES, d.density),
    glass: pick(raw.glass, GLASS_LEVELS, d.glass),
    motion: pick(raw.motion, MOTION_LEVELS, d.motion),
    background: pick(raw.background, BACKGROUNDS, d.background ?? "silk"),
    radiusScale: clamp(raw.radiusScale, APPEARANCE_RANGES.radiusScale, d.radiusScale),
    borderWidth: clamp(raw.borderWidth, APPEARANCE_RANGES.borderWidth, d.borderWidth),
    uiScale: clamp(raw.uiScale, APPEARANCE_RANGES.uiScale, d.uiScale),
    accentHue:
      raw.accentHue === null || raw.accentHue === undefined
        ? d.accentHue
        : clamp(raw.accentHue, APPEARANCE_RANGES.accentHue, 25),
    accentColor: raw.accentColor === undefined ? (d.accentColor ?? null) : normalizeHex(raw.accentColor),
    accentColor2: raw.accentColor2 === undefined ? (d.accentColor2 ?? null) : normalizeHex(raw.accentColor2),
    canvasTint: raw.canvasTint === undefined ? (d.canvasTint ?? null) : normalizeHex(raw.canvasTint),
    backgroundImage: raw.backgroundImage === undefined ? (d.backgroundImage ?? null) : normalizeImageUrl(raw.backgroundImage),
    fontSans: pick(raw.fontSans, FONT_IDS.sans, d.fontSans),
    fontDisplay: pick(raw.fontDisplay, FONT_IDS.display, d.fontDisplay),
    fontMono: pick(raw.fontMono, FONT_IDS.mono, d.fontMono),
  };
  return { ...value, ...config.locked };
}

/** The mode actually shown: `light` or `dark`, using `prefersDark` (the operating system setting) when `mode` is `system`. */
export function resolveMode(
  mode: Mode,
  prefersDark: boolean,
): "light" | "dark" {
  return mode === "system" ? (prefersDark ? "dark" : "light") : mode;
}

/** The palette parameters an appearance sets: its custom colours, or a custom accent hue. An accent colour replaces the accent hue. */
export function appearanceColourVars(appearance: Pick<Appearance, "accentHue" | "accentColor" | "accentColor2" | "canvasTint">): Record<string, string> {
  const custom = customColourVars({
    accentColor: appearance.accentColor ?? null,
    accentColor2: appearance.accentColor2 ?? null,
    canvasTint: appearance.canvasTint ?? null,
  });
  if (appearance.accentHue !== null && !("--accent-h" in custom)) {
    custom["--accent-h"] = String(appearance.accentHue);
    custom["--accent-2-h"] = String((appearance.accentHue + 340) % 360);
  }
  return custom;
}

/** Preload the active font files so a non-default choice paints in its face on the first frame. */
function preloadFonts(appearance: Appearance) {
  for (const id of [
    appearance.fontSans,
    appearance.fontDisplay,
    appearance.fontMono,
  ]) {
    const href = FONT_PRELOAD[id];
    if (
      !href ||
      document.head.querySelector(`link[rel="preload"][href="${href}"]`)
    )
      continue;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    link.href = href;
    document.head.append(link);
  }
}

/** Apply preferences to the document element. Pure DOM; safe to call repeatedly. */
export function applyAppearance(
  root: HTMLElement,
  appearance: Appearance,
  prefersDark: boolean,
) {
  const flat = appearance.style === "flat";
  root.dataset.style = flat ? "flat" : "glass";
  root.dataset.mode = resolveMode(appearance.mode, prefersDark);
  root.dataset.palette = appearance.palette;
  root.dataset.density = appearance.density;
  root.dataset.glass = flat ? "solid" : appearance.glass;
  if (appearance.glassRendering === "none") root.dataset.glassRendering = "none";
  else delete root.dataset.glassRendering;
  if (!flat && appearance.glassVariant && appearance.glassVariant !== "classic")
    root.dataset.glassVariant = appearance.glassVariant;
  else delete root.dataset.glassVariant;
  if (appearance.cornerShape === "squircle") root.dataset.cornerShape = "squircle";
  else delete root.dataset.cornerShape;
  // The level floating chrome draws at in Flat; Solid is Flat's own opaque fill.
  if (flat && appearance.floatingChrome === "glass" && appearance.glass !== "solid")
    root.dataset.floatingChrome = appearance.glass;
  else delete root.dataset.floatingChrome;
  if (appearance.darkCanvas && appearance.darkCanvas !== "default")
    root.dataset.darkCanvas = appearance.darkCanvas;
  else delete root.dataset.darkCanvas;
  root.dataset.background = flat ? "plain" : appearance.background ?? "silk";
  if (flat) root.dataset.motion = "reduced";
  else if (appearance.motion === "system") delete root.dataset.motion;
  else root.dataset.motion = appearance.motion;
  root.dataset.fontSans = appearance.fontSans;
  root.dataset.fontDisplay = appearance.fontDisplay;
  root.dataset.fontMono = appearance.fontMono;
  const set = (name: string, value: number, fallback: number, unit = "") => {
    if (value === fallback) root.style.removeProperty(name);
    else root.style.setProperty(name, `${value}${unit}`);
  };
  set("--radius-scale", appearance.radiusScale, 1);
  set("--border-width", appearance.borderWidth, 1, "px");
  set("--ui-scale", appearance.uiScale, 1);
  // Custom colours set palette parameters inline.
  const custom = appearanceColourVars(appearance);
  for (const name of CUSTOM_COLOUR_VARS) {
    const value = custom[name];
    if (value === undefined) root.style.removeProperty(name);
    else root.style.setProperty(name, value);
  }
  const picture = normalizeImageUrl(appearance.backgroundImage);
  if (picture) root.style.setProperty("--canvas-picture", `url(${JSON.stringify(picture)})`);
  else root.style.removeProperty("--canvas-picture");
  if (root.ownerDocument === document) preloadFonts(appearance);
}

/** Computed colours: a page with no background, and the black canvas (--dark-canvas). */
const CLEAR = "rgba(0, 0, 0, 0)"; // tokens:allow compares a computed value
const BLACK = "rgb(0, 0, 0)"; // tokens:allow the boot script runs before the stylesheet
/** Marks the theme-color tag the appearance runtime owns. */
const THEME_COLOR_TAG = "data-glass-ux-theme-color";

/**
 * Set the browser's `theme-color` to the page's own colour (the computed background of `<html>`,
 * which is `--canvas`), or remove the tag with `false`. The tag goes before the application's own,
 * which stay as they are: browsers use the first that applies. `AppearanceProvider` calls it when
 * `configureAppearance({ themeColor: true })` is set; call it yourself after `applyAppearance`
 * on a page without the provider.
 */
export function syncThemeColor(enabled = true) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${THEME_COLOR_TAG}]`);
  if (!enabled) {
    tag?.remove();
    return;
  }
  const colour = getComputedStyle(document.documentElement).backgroundColor;
  // No page colour: the stylesheet has not loaded, or the application cleared it.
  if (!colour || colour === "transparent" || colour === CLEAR) return;
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = "theme-color";
    tag.setAttribute(THEME_COLOR_TAG, "");
    document.head.prepend(tag);
  }
  if (tag.content !== colour) tag.content = colour;
}

/**
 * The boot script's theme-color step: black is known at once; another canvas is read from the
 * stylesheet, again when the document is parsed in case the sheet follows the script.
 */
const BOOT_THEME_COLOR = `var K=a.darkCanvas,B=m==="dark"&&(K==="black"||K==="black-on-phones"&&matchMedia(${JSON.stringify(PHONE_QUERY)}).matches);
var T=function(){var c=B?"${BLACK}":getComputedStyle(d).backgroundColor;if(!c||c==="transparent"||c==="${CLEAR}")return;var t=document.head.querySelector("meta[${THEME_COLOR_TAG}]");if(!t){t=document.createElement("meta");t.name="theme-color";t.setAttribute("${THEME_COLOR_TAG}","");document.head.insertBefore(t,document.head.firstChild)}t.content=c};
T();if(!B&&document.readyState==="loading")document.addEventListener("DOMContentLoaded",T);`;

/**
 * The blocking boot script, serialised into <head> so the first frame is already themed.
 * It is a standalone literal (minification would rename identifiers inside stringified
 * functions); appearance.test.ts proves it applies exactly what applyAppearance applies.
 * The project's defaults and locks are baked in when the document is rendered.
 */
export function appearanceBootScript() {
  const j = JSON.stringify;
  const d = { ...BASE_APPEARANCE, ...config.defaults };
  return `(function(){try{var d=document.documentElement,s=null,L=${j(config.locked)},D=${j(d)},P=${j(FONT_PRELOAD)};
try{s=JSON.parse(localStorage.getItem(${j(APPEARANCE_STORAGE_KEY)})||"null")}catch(e){}
s=s&&typeof s==="object"?s:{};
function o(v,a,f){return a.indexOf(v)>=0?v:f}
function n(v,lo,hi,f){return typeof v==="number"&&isFinite(v)?Math.min(hi,Math.max(lo,v)):f}
function x(v){if(typeof v!=="string")return null;var m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());if(!m)return null;var h=m[1].toLowerCase();return "#"+(h.length===3?h.replace(/./g,function(c){return c+c}):h)}
function u(v){if(typeof v!=="string")return null;v=v.trim();return v.length>0&&v.length<=${MAX_IMAGE_URL}&&${IMAGE_URL.toString()}.test(v)?v:null}
var a={style:o(s.style,${j(VISUAL_STYLES)},D.style||"glass"),glassRendering:o(s.glassRendering,${j(GLASS_RENDERINGS)},o(D.glassRendering,${j(GLASS_RENDERINGS)},"live")),glassVariant:o(s.glassVariant,${j(GLASS_VARIANTS)},D.glassVariant||"classic"),cornerShape:o(s.cornerShape,${j(CORNER_SHAPES)},D.cornerShape||"round"),floatingChrome:o(s.floatingChrome,${j(FLOATING_CHROMES)},D.floatingChrome||"match"),darkCanvas:o(s.darkCanvas,${j(DARK_CANVASES)},D.darkCanvas||"default"),mode:o(s.mode,${j(MODES)},D.mode),palette:o(s.palette,${j(PALETTES)},D.palette),density:o(s.density,${j(DENSITIES)},D.density),glass:o(s.glass,${j(GLASS_LEVELS)},D.glass),motion:o(s.motion,${j(MOTION_LEVELS)},D.motion),background:o(s.background,${j(BACKGROUNDS)},D.background||"silk"),
radiusScale:n(s.radiusScale,0,1.5,D.radiusScale),borderWidth:n(s.borderWidth,0.5,2,D.borderWidth),uiScale:n(s.uiScale,0.875,1.25,D.uiScale),
accentHue:s.accentHue==null?D.accentHue:n(s.accentHue,0,360,25),
accentColor:s.accentColor===undefined?(D.accentColor||null):x(s.accentColor),accentColor2:s.accentColor2===undefined?(D.accentColor2||null):x(s.accentColor2),canvasTint:s.canvasTint===undefined?(D.canvasTint||null):x(s.canvasTint),backgroundImage:s.backgroundImage===undefined?(D.backgroundImage||null):u(s.backgroundImage),
fontSans:o(s.fontSans,${j(FONT_IDS.sans)},D.fontSans),fontDisplay:o(s.fontDisplay,${j(FONT_IDS.display)},D.fontDisplay),fontMono:o(s.fontMono,${j(FONT_IDS.mono)},D.fontMono)};
for(var k in L)a[k]=L[k];
var m=a.mode;if(m==="system")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
var F=a.style==="flat";d.dataset.style=F?"flat":"glass";
d.dataset.mode=m;d.dataset.palette=a.palette;d.dataset.density=a.density;d.dataset.glass=F?"solid":a.glass;if(a.glassRendering==="none")d.dataset.glassRendering="none";if(!F&&a.glassVariant&&a.glassVariant!=="classic")d.dataset.glassVariant=a.glassVariant;if(a.cornerShape==="squircle")d.dataset.cornerShape="squircle";
if(F&&a.floatingChrome==="glass"&&a.glass!=="solid")d.dataset.floatingChrome=a.glass;if(a.darkCanvas&&a.darkCanvas!=="default")d.dataset.darkCanvas=a.darkCanvas;
d.dataset.background=F?"plain":a.background;
if(F)d.dataset.motion="reduced";else if(a.motion!=="system")d.dataset.motion=a.motion;
d.dataset.fontSans=a.fontSans;d.dataset.fontDisplay=a.fontDisplay;d.dataset.fontMono=a.fontMono;
if(a.radiusScale!==1)d.style.setProperty("--radius-scale",String(a.radiusScale));
if(a.borderWidth!==1)d.style.setProperty("--border-width",a.borderWidth+"px");
if(a.uiScale!==1)d.style.setProperty("--ui-scale",String(a.uiScale));
var C=(${BOOT_CUSTOM_COLOUR})(a.accentColor,a.accentColor2,a.canvasTint);
if(a.accentHue!==null&&!("--accent-h" in C)){C["--accent-h"]=String(a.accentHue);C["--accent-2-h"]=String((a.accentHue+340)%360)}
${j(CUSTOM_COLOUR_VARS)}.forEach(function(k){if(C[k]!==undefined)d.style.setProperty(k,C[k])});
var I=u(a.backgroundImage);if(I)d.style.setProperty("--canvas-picture","url("+JSON.stringify(I)+")");
[a.fontSans,a.fontDisplay,a.fontMono].forEach(function(id){var h=P[id];if(!h||document.head.querySelector('link[rel="preload"][href="'+h+'"]'))return;var l=document.createElement("link");l.rel="preload";l.as="font";l.type="font/woff2";l.crossOrigin="anonymous";l.href=h;document.head.appendChild(l)});
${config.themeColor ? BOOT_THEME_COLOR : ""}
}catch(e){}})()`;
}

/** Register an application-owned CSS palette before configuring its defaults. */
export function definePalette(id: string, label: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(id))
    throw new Error("Use a lowercase CSS-safe palette identifier");
  if (!PALETTES.includes(id)) PALETTES.push(id);
  PALETTE_LABELS[id] = label;
  return id;
}

/**
 * Register an application-owned background before configuring its defaults. Its CSS belongs
 * to the application: set `--canvas-image` (and `--canvas-image-size`) for
 * `:where(:root[data-background="<id>"]) :is(.canvas-ambient, .canvas-background)`.
 */
export function defineBackground(id: string, label: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(id))
    throw new Error("Use a lowercase CSS-safe background identifier");
  if (!BACKGROUNDS.includes(id)) BACKGROUNDS.push(id);
  BACKGROUND_LABELS[id] = label;
  return id;
}
