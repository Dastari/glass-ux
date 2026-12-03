import { isTransparencyReduced } from "./optics.js";

/**
 * Runtime Snell's Law SVG displacement + RGB chromatic dispersion engine for Liquid Glass
 * (`data-glass-variant="hybrid"` and `"snell"`).
 *
 * Key properties:
 * - Zero work when variant is not `hybrid` or `snell`, in Flat/Solid/No-Blur/reduced-transparency,
 *   during SSR, or in browsers without `backdrop-filter: url(#…)`.
 * - Strictly inward SDF normals with a smooth 0..2px boundary taper so displacement never
 *   samples outside the element box (eliminating edge mirroring).
 * - Half-resolution cached geometry buckets stored in one hidden `<svg>` on `document.body`,
 *   with `objectBoundingBox` `<feImage preserveAspectRatio="none">` so small size changes reuse
 *   the same filter smoothly.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const LAYER_SELECTOR = ".glass-chrome, .glass-panel, .glass-overlay, .glass-float, .glass-detached";
const CONTROL_SELECTOR = '.fa-segmented, .fa-control, .glass-control, .fa-btn:not([data-variant="ghost"])';
const HYBRID_SELECTOR = `.glass-chrome, .glass-overlay, .glass-float, .glass-detached, ${CONTROL_SELECTOR}`;
const SNELL_SELECTOR = `${LAYER_SELECTOR}, ${CONTROL_SELECTOR}`;
const MAX_CACHED_FILTERS = 64;

let installs = 0;
let uninstall: (() => void) | null = null;

function supportsBackdropUrl(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("backdrop-filter", "url(#x)")
  );
}

/** Generate a half-resolution strictly-inward Snell convex bezel displacement map PNG data URL. */
function buildSnellDataUrl(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): string | null {
  if (typeof document === "undefined") return null;
  const scale = 0.5;
  const cw = Math.max(24, Math.min(360, Math.round(width * scale)));
  const ch = Math.max(24, Math.min(360, Math.round(height * scale)));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(cw, ch);
  const data = img.data;

  const hw = cw / 2;
  const hh = ch / 2;
  const rx = Math.min(radius * (cw / width), hw, hh);
  const bx = hw - rx;
  const by = hh - rx;
  const bz = Math.max(4, bezel * Math.min(cw / width, ch / height));

  const sdfInside = (px: number, py: number) => {
    const ax = Math.abs(px - hw) - bx;
    const ay = Math.abs(py - hh) - by;
    const qx = Math.max(ax, 0);
    const qy = Math.max(ay, 0);
    return -(Math.hypot(qx, qy) + Math.min(Math.max(ax, ay), 0) - rx);
  };

  const n1 = 1.0;
  const n2 = 1.48;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = (y * cw + x) * 4;
      const d = sdfInside(x + 0.5, y + 0.5);
      let dx = 0;
      let dy = 0;

      if (d > 0.5 && d < bz) {
        const gx = sdfInside(x + 1.5, y + 0.5) - sdfInside(x - 0.5, y + 0.5);
        const gy = sdfInside(x + 0.5, y + 1.5) - sdfInside(x + 0.5, y - 0.5);
        const glen = Math.hypot(gx, gy) || 1;
        const nx = gx / glen;
        const ny = gy / glen;

        const t = d / bz;
        const edgeGuard = Math.min(1, (d - 0.5) / 1.5);
        const u = 1 - t;
        const slope = Math.min(
          Math.pow(u, 3) / Math.pow(Math.max(0.02, 1 - Math.pow(u, 4)), 0.75),
          2.6,
        );
        const sinTheta = slope / Math.hypot(1, slope);
        const refract = (1 - n1 / n2) * sinTheta * edgeGuard;
        dx = nx * refract;
        dy = ny * refract;
      }

      data[idx] = Math.round(128 + Math.max(-1, Math.min(1, dx)) * 127);
      data[idx + 1] = Math.round(128 + Math.max(-1, Math.min(1, dy)) * 127);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function quantize(value: number, step: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value / step) * step));
}

function makeFilterEl(
  id: string,
  href: string,
  scalePx: number,
): SVGFilterElement {
  const filter = document.createElementNS(SVG_NS, "filter");
  filter.setAttribute("id", id);
  filter.setAttribute("x", "0%");
  filter.setAttribute("y", "0%");
  filter.setAttribute("width", "100%");
  filter.setAttribute("height", "100%");
  filter.setAttribute("color-interpolation-filters", "sRGB");

  const feImage = document.createElementNS(SVG_NS, "feImage");
  feImage.setAttribute("href", href);
  feImage.setAttribute("x", "0%");
  feImage.setAttribute("y", "0%");
  feImage.setAttribute("width", "100%");
  feImage.setAttribute("height", "100%");
  feImage.setAttribute("preserveAspectRatio", "none");
  feImage.setAttribute("result", "disp");
  filter.appendChild(feImage);

  const channels: Array<[string, number, string]> = [
    ["R", scalePx * 1.12, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
    ["G", scalePx, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
    ["B", scalePx * 0.88, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
  ];

  for (const [ch, sc, matrix] of channels) {
    const disp = document.createElementNS(SVG_NS, "feDisplacementMap");
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "disp");
    disp.setAttribute("scale", sc.toFixed(1));
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");
    disp.setAttribute("result", `d${ch}`);
    filter.appendChild(disp);

    const cm = document.createElementNS(SVG_NS, "feColorMatrix");
    cm.setAttribute("in", `d${ch}`);
    cm.setAttribute("type", "matrix");
    cm.setAttribute("values", matrix);
    cm.setAttribute("result", `c${ch}`);
    filter.appendChild(cm);
  }

  const blend1 = document.createElementNS(SVG_NS, "feBlend");
  blend1.setAttribute("in", "cR");
  blend1.setAttribute("in2", "cG");
  blend1.setAttribute("mode", "screen");
  blend1.setAttribute("result", "rg");
  filter.appendChild(blend1);

  const blend2 = document.createElementNS(SVG_NS, "feBlend");
  blend2.setAttribute("in", "rg");
  blend2.setAttribute("in2", "cB");
  blend2.setAttribute("mode", "screen");
  filter.appendChild(blend2);

  return filter;
}

/**
 * Install the Liquid Glass Snell refraction manager.
 *
 * `AppearanceProvider` installs it automatically. Calls are reference-counted; the returned
 * function removes this installation.
 */
export function installLiquidRefraction(): () => void {
  if (typeof document === "undefined" || !supportsBackdropUrl()) return () => {};
  installs += 1;
  if (installs === 1) uninstall = start();
  let removed = false;
  return () => {
    if (removed) return;
    removed = true;
    installs -= 1;
    if (installs === 0) {
      uninstall?.();
      uninstall = null;
    }
  };
}

function start(): () => void {
  const root = document.documentElement;
  let svg: SVGSVGElement | null = null;
  let defs: SVGDefsElement | null = null;
  const cache = new Map<string, string>();
  const activeEls = new Set<HTMLElement>();
  let nextId = 0;
  let frame = 0;
  let domObserver: MutationObserver | null = null;
  let resizeObserver: ResizeObserver | null = null;

  const activeVariant = (): "hybrid" | "snell" | null => {
    const style = root.dataset.style;
    if (style === "flat") return null;
    if (root.dataset.glassRendering === "none") return null;
    if (isTransparencyReduced(root)) return null;
    const glass = root.dataset.glass;
    if (glass === "reduced" || glass === "solid") return null;
    const v = root.dataset.glassVariant;
    if (v === "hybrid" || v === "snell") return v;
    return null;
  };

  const ensureSvg = () => {
    if (svg && svg.isConnected && defs) return defs;
    svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("data-glass-liquid-filters", "");
    svg.style.position = "fixed";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "hidden";
    defs = document.createElementNS(SVG_NS, "defs");
    svg.appendChild(defs);
    document.body?.appendChild(svg);
    return defs;
  };

  const getOrCreateFilterId = (width: number, height: number, radius: number): string | null => {
    const step = Math.min(width, height) < 88 ? 8 : 24;
    const qw = quantize(width, step, 32, 1600);
    const qh = quantize(height, step, 32, 1200);
    const qr = quantize(Math.min(radius, Math.min(qw, qh) / 2), 4, 8, 64);
    const bezel = Math.round(Math.max(12, Math.min(22, Math.min(qw, qh) * 0.24)));
    const scalePx = Math.min(qw, qh) < 88 ? 22 : 20;
    const key = `${qw}x${qh}r${qr}b${bezel}`;

    const hit = cache.get(key);
    if (hit) return hit;

    const defsEl = ensureSvg();
    if (!defsEl) return null;

    if (cache.size >= MAX_CACHED_FILTERS) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) {
        const oldId = cache.get(oldestKey);
        if (oldId) defsEl.querySelector(`#${oldId}`)?.remove();
        cache.delete(oldestKey);
      }
    }

    const href = buildSnellDataUrl(qw, qh, qr, bezel);
    if (!href) return null;
    const id = `fa-liq-${++nextId}`;
    defsEl.appendChild(makeFilterEl(id, href, scalePx));
    cache.set(key, id);
    return id;
  };

  const applyToElement = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 24) {
      el.style.removeProperty("--_liquid-filter");
      return;
    }
    const cs = getComputedStyle(el);
    const r = Number.parseFloat(cs.borderTopLeftRadius) || 16;
    const id = getOrCreateFilterId(rect.width, rect.height, r);
    if (id) el.style.setProperty("--_liquid-filter", `url(#${id})`);
  };

  const clearAll = () => {
    for (const el of activeEls) {
      el.style.removeProperty("--_liquid-filter");
      resizeObserver?.unobserve(el);
    }
    activeEls.clear();
    domObserver?.disconnect();
    domObserver = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    svg?.remove();
    svg = null;
    defs = null;
    cache.clear();
  };

  const sync = () => {
    frame = 0;
    const variant = activeVariant();
    if (!variant) {
      clearAll();
      return;
    }

    if (!resizeObserver && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver((entries) => {
        if (!activeVariant()) return;
        for (const entry of entries) {
          if (entry.target instanceof HTMLElement && activeEls.has(entry.target)) {
            applyToElement(entry.target);
          }
        }
      });
    }

    if (!domObserver && document.body) {
      domObserver = new MutationObserver((records) => {
        if (records.every((r) => svg && (r.target === svg || svg.contains(r.target)))) return;
        schedule();
      });
      domObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    const selector = variant === "snell" ? SNELL_SELECTOR : HYBRID_SELECTOR;
    const rawMatched = document.querySelectorAll<HTMLElement>(selector);
    const matched = new Set<HTMLElement>();
    for (const el of rawMatched) {
      // Never attach Snell SVG filters to controls nested inside a blurred layer (R4.2).
      if (!el.matches(LAYER_SELECTOR) && el.closest(LAYER_SELECTOR)) continue;
      matched.add(el);
    }

    for (const el of activeEls) {
      if (!matched.has(el) || !el.isConnected) {
        el.style.removeProperty("--_liquid-filter");
        resizeObserver?.unobserve(el);
        activeEls.delete(el);
      }
    }

    for (const el of matched) {
      if (!activeEls.has(el)) {
        activeEls.add(el);
        resizeObserver?.observe(el);
      }
      applyToElement(el);
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };

  const rootObserver = new MutationObserver(() => schedule());
  rootObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-glass-variant", "data-glass", "data-glass-rendering", "data-style", "data-corner-shape"],
  });

  schedule();

  return () => {
    if (frame) cancelAnimationFrame(frame);
    rootObserver.disconnect();
    clearAll();
  };
}
