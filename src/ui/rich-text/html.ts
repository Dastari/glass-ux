/**
 * DOM helpers for RichTextInput's HTML format. They need a DOM (`DOMParser`), so they run in
 * the browser, not on a server. No Lexical here: the public entry re-exports `htmlToPlainText`.
 */

/** Where HTML entered the editor, passed to `sanitizeHtml` and `onDiscard`: the value (or a reopened draft), a paste, or `insertHtml`. */
export type RichTextHtmlSource = "value" | "paste" | "insert";

/**
 * Elements, attributes and inline CSS properties discarded when HTML enters the editor:
 * removed by the safety floor or outside the editable subset outside kept blocks.
 */
export interface RichTextDiscardReport {
  /** Where the HTML entered the editor (`"value"`, `"paste"` or `"insert"`). */
  source: RichTextHtmlSource;
  /** Lowercase tag names removed or flattened (deduplicated). */
  elements: string[];
  /** Lowercase attribute names removed (deduplicated). */
  attributes: string[];
  /** Lowercase CSS property names dropped (deduplicated). */
  styles: string[];
}

/** Mutable sets gathered while cleaning and importing an HTML fragment. */
export interface HtmlDiscardCollector {
  elements: Set<string>;
  attributes: Set<string>;
  styles: Set<string>;
}

/** Create an empty discard collector for one import pass. */
export function createDiscardCollector(): HtmlDiscardCollector {
  return { elements: new Set(), attributes: new Set(), styles: new Set() };
}

/** Turn collected discard sets into a report, or null when nothing was dropped. */
export function toDiscardReport(source: RichTextHtmlSource, dropped: HtmlDiscardCollector): RichTextDiscardReport | null {
  if (!dropped.elements.size && !dropped.attributes.size && !dropped.styles.size) return null;
  return {
    source,
    elements: [...dropped.elements],
    attributes: [...dropped.attributes],
    styles: [...dropped.styles],
  };
}

function stylePropertyNames(raw: string): string[] {
  const names: string[] = [];
  for (const part of raw.split(";")) {
    const colon = part.indexOf(":");
    if (colon <= 0) continue;
    const property = part.slice(0, colon).trim().toLowerCase();
    if (property) names.push(property);
  }
  return names;
}

/**
 * Elements kept whole, as written, rather than converted into editable text: a mail client's
 * quoted message (`blockquote[type=cite]`, Gmail's `.gmail_quote`), any table, and anything the
 * host marks with `data-preserve`.
 */
export const DEFAULT_RICH_TEXT_PRESERVE = 'blockquote[type="cite"], .gmail_quote, table, [data-preserve]';

/** The placeholder element an import puts in place of each preserved element. */
export const PRESERVE_TAG = "glass-preserve";

// Elements that can run code, load a page or submit anything. Never kept, whatever the host's policy.
const DROPPED =
  "script, noscript, iframe, frame, frameset, object, embed, applet, base, meta, link, form, input, button, select, textarea, option, dialog, template, portal, svg script, math";
const URL_ATTRIBUTES = new Set(["href", "src", "action", "formaction", "xlink:href", "background", "poster", "cite", "srcset", "longdesc", "lowsrc", "dynsrc"]);
const IMAGE_DATA = /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp);base64,[a-z\d+/=\s]+$/i;
const SAFE_SCHEME = /^(?:https?|mailto|tel|cid):/i;

/** A destination that cannot run code: http(s), mailto:, tel:, cid:, relative, or a raster `data:` image. */
function safeDestination(value: string, attribute: string, element: Element) {
  // Browsers ignore whitespace and control characters inside a scheme ("java\tscript:").
  const compact = [...value].filter((character) => character.charCodeAt(0) > 32).join("");
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(compact)?.[1];
  if (!scheme) return true;
  if (SAFE_SCHEME.test(compact)) return true;
  return attribute === "src" && element.localName === "img" && IMAGE_DATA.test(value);
}

/**
 * The editor's own floor, applied after the host's `sanitizeHtml` on every path: it removes
 * elements that run code or submit forms, event handler attributes, `srcdoc`, and destinations
 * with executable schemes. It is not an allow-list; the host's sanitizer sets the policy.
 */
export function scrubHtml(root: ParentNode, dropped?: HtmlDiscardCollector) {
  for (const element of root.querySelectorAll(DROPPED)) {
    dropped?.elements.add(element.localName);
    element.remove();
  }
  for (const element of root.querySelectorAll("*")) {
    // A copy: removing from the live attribute list while walking it would skip the next one.
    for (const { name, value } of Array.from(element.attributes)) {
      const key = name.toLowerCase();
      if (key.startsWith("on") || key === "srcdoc" || key === "formaction") {
        dropped?.attributes.add(key);
        element.removeAttribute(name);
      } else if (URL_ATTRIBUTES.has(key) && !safeDestination(value, key, element)) {
        dropped?.attributes.add(key);
        element.removeAttribute(name);
      } else if (key === "style" && /expression\s*\(|javascript:|behavior\s*:|-moz-binding/i.test(value)) {
        if (dropped) {
          const properties = stylePropertyNames(value);
          if (properties.length) for (const property of properties) dropped.styles.add(property);
          else dropped.attributes.add(key);
        }
        element.removeAttribute(name);
      }
    }
  }
}

/** Parse an HTML fragment into an inert document: nothing in it runs or loads. */
export function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
}

/** Host sanitizer, then the editor's floor. Returns the cleaned body. */
export function cleanHtml(
  html: string,
  source: RichTextHtmlSource,
  sanitize?: (html: string, source: RichTextHtmlSource) => string,
  dropped?: HtmlDiscardCollector,
): HTMLElement {
  const body = parseHtml(sanitize ? sanitize(html, source) : html).body;
  scrubHtml(body, dropped);
  return body;
}

/**
 * Replace each outermost element matching `selector` with a `<glass-preserve data-index>`
 * placeholder, returning the elements' HTML in order.
 */
export function markPreserved(body: HTMLElement, selector: string): string[] {
  const kept: string[] = [];
  if (!selector) return kept;
  let matches: Element[];
  try {
    matches = [...body.querySelectorAll(selector)];
  } catch {
    return kept;
  }
  for (const element of matches) {
    // An element inside one already kept goes with it.
    if (!element.isConnected || element.parentElement?.closest(`[data-glass-kept]`)) continue;
    element.setAttribute("data-glass-kept", "");
  }
  for (const element of body.querySelectorAll("[data-glass-kept]")) {
    element.removeAttribute("data-glass-kept");
    const placeholder = body.ownerDocument.createElement(PRESERVE_TAG);
    placeholder.setAttribute("data-index", String(kept.length));
    kept.push(element.outerHTML);
    element.replaceWith(placeholder);
  }
  return kept;
}

const BLOCKS = new Set([
  "address", "article", "aside", "center", "dd", "details", "div", "dl", "dt", "fieldset", "figcaption",
  "figure", "footer", "header", "li", "main", "nav", "pre", "section", "summary", "tbody", "thead", "tfoot", "tr",
]);
const SKIPPED = new Set(["head", "style", "script", "template", "title", "noscript"]);

/** Text of one element on its own, trimmed. */
function plain(node: Node): string {
  let out = "";
  let listEnd = -1;
  const gap = (lines: number) => {
    if (!out) return;
    out = out.replace(/ +$/, "");
    const have = /\n*$/.exec(out)![0].length;
    if (have < lines) out += "\n".repeat(lines - have);
  };
  const text = (value: string) => {
    let next = value.replace(/[ \t\r\n\u00a0]+/g, " ");
    if (!out || out.endsWith("\n") || out.endsWith(" ")) next = next.replace(/^ /, "");
    out += next;
  };
  const walk = (parent: Node) => {
    for (const child of parent.childNodes) {
      if (child.nodeType === 3) {
        text(child.textContent ?? "");
        continue;
      }
      if (child.nodeType !== 1) continue;
      const element = child as Element;
      const tag = element.localName;
      if (SKIPPED.has(tag)) continue;
      if (tag === "br") {
        out = out.replace(/ +$/, "") + "\n";
      } else if (tag === "img") {
        const alt = element.getAttribute("alt")?.trim();
        if (alt) text(`[${alt}]`);
      } else if (tag === "hr") {
        gap(2);
        out += "---";
        gap(2);
      } else if (tag === "a") {
        const before = out.length;
        walk(element);
        const label = out.slice(before).trim();
        const href = element.getAttribute("href") ?? "";
        const shown = href.replace(/^mailto:/i, "");
        if (href && !href.startsWith("#") && shown !== label) text(` <${shown}>`);
      } else if (tag === "blockquote") {
        const inner = plain(element);
        gap(2);
        out += inner.split("\n").map((line) => (line ? `> ${line}` : ">")).join("\n");
        gap(2);
      } else if (tag === "ul" || tag === "ol") {
        let index = Number(element.getAttribute("start") ?? 1) || 1;
        // Lists in a row read as one list.
        if (out.length === listEnd) out = out.replace(/\n+$/, "\n");
        else gap(2);
        for (const item of element.children) {
          if (item.localName !== "li") continue;
          const marker = tag === "ol" ? `${index++}. ` : "- ";
          const lines = plain(item).replace(/\n{2,}/g, "\n").split("\n");
          out += marker + lines.map((line, at) => (at ? " ".repeat(marker.length) + line : line)).join("\n") + "\n";
        }
        gap(2);
        listEnd = out.length;
      } else if (tag === "table") {
        gap(2);
        for (const row of element.querySelectorAll("tr")) {
          if (row.closest("table") !== element) continue;
          out += [...row.children].map((cell) => plain(cell).replace(/\s*\n\s*/g, " ")).join("\t") + "\n";
        }
        gap(2);
      } else if (tag === "p" || /^h[1-6]$/.test(tag)) {
        gap(2);
        walk(element);
        gap(2);
      } else if (BLOCKS.has(tag)) {
        gap(1);
        walk(element);
        gap(1);
      } else walk(element);
    }
  };
  walk(node);
  return out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * The plain-text alternative of an HTML fragment, for a `text/plain` part beside it: a blank
 * line between paragraphs, `> ` before quoted lines, `- ` or `1. ` before list items, a link's
 * address after its text when they differ, an image's alternative text in brackets, and
 * tab-separated table cells. Needs a DOM.
 */
export function htmlToPlainText(html: string): string {
  return plain(parseHtml(html).body);
}
