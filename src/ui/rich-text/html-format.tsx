import { $insertGeneratedNodes } from "@lexical/clipboard";
import { $isCodeNode } from "@lexical/code";
import { $generateNodesFromDOM } from "@lexical/html";
import { $isLinkNode } from "@lexical/link";
import { $isListItemNode, $isListNode, type ListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import { $isHeadingNode, $isQuoteNode } from "@lexical/rich-text";
import {
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  PASTE_COMMAND,
  SKIP_DOM_SELECTION_TAG,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type TextFormatType,
} from "lexical";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IconTrash } from "../../icons/generated/icons.js";
import { isRtl } from "../../lib/direction.js";
import { useMessages } from "../../lib/i18n/index.js";
import { Button } from "../button/index.js";
import {
  cleanHtml,
  createDiscardCollector,
  markPreserved,
  parseHtml,
  PRESERVE_TAG,
  toDiscardReport,
  type HtmlDiscardCollector,
  type RichTextDiscardReport,
  type RichTextHtmlSource,
} from "./html.js";
import {
  $isMarkdownImageNode,
  ImagePolicyContext,
  imagePreviewUrl,
  MarkdownImageNode,
  type RichTextImageAlign,
  type RichTextImagePolicy,
} from "./image-node.js";
import { richTextHtmlMessages } from "./html-messages.js";
import { $isUploadNode } from "./upload-node.js";
import { isSafeRichTextUrl } from "./urls.js";

/** The HTML options an import reads; the editor keeps the latest in a ref. */
export interface HtmlOptions {
  sanitizeHtml?: (html: string, source: RichTextHtmlSource) => string;
  preserve: string;
  onDiscard?: (report: RichTextDiscardReport) => void;
  /** Direction active during the last initial value import; synced once the DOM mounts. */
  importedRtl?: boolean;
}

// ---------------------------------------------------------------------------------------------
// The preserved block

type SerializedHtmlBlock = SerializedLexicalNode & { html: string };

/**
 * HTML the editor keeps as written: a quoted message, a table, anything the `preserve`
 * selector matches. It exports its HTML unchanged, shows it in an isolated frame, and can be
 * removed or turned into editable text (losing what the editor cannot represent).
 */
export class HtmlBlockNode extends DecoratorNode<ReactNode> {
  __html: string;

  static override getType() {
    return "glass-html-block";
  }
  static override clone(node: HtmlBlockNode) {
    return new HtmlBlockNode(node.__html, node.__key);
  }
  static override importJSON(node: SerializedHtmlBlock) {
    return new HtmlBlockNode(node.html);
  }
  constructor(html: string, key?: NodeKey) {
    super(key);
    this.__html = html;
  }
  override exportJSON(): SerializedHtmlBlock {
    return { ...super.exportJSON(), type: "glass-html-block", version: 1, html: this.__html };
  }
  override createDOM() {
    const element = document.createElement("div");
    element.className = "fa-rich-text-kept";
    element.contentEditable = "false";
    return element;
  }
  override updateDOM() {
    return false;
  }
  override exportDOM(): DOMExportOutput {
    const template = document.createElement("template");
    template.innerHTML = this.__html;
    const element = template.content.firstElementChild;
    return { element: element instanceof HTMLElement ? element : document.createElement("div") };
  }
  override isInline() {
    return false;
  }
  override isKeyboardSelectable() {
    return true;
  }
  override getTextContent() {
    return "\n\n";
  }
  override decorate() {
    return <KeptBlock nodeKey={this.__key} html={this.__html} />;
  }
}

export function $isHtmlBlockNode(node: LexicalNode | null | undefined): node is HtmlBlockNode {
  return node instanceof HtmlBlockNode;
}

const keptAssetsCache = new Map<string, readonly string[]>();

/** Image `src` references inside a kept HTML block. */
export function extractHtmlBlockAssets(node: LexicalNode): readonly string[] {
  if (!$isHtmlBlockNode(node)) return [];
  const cached = keptAssetsCache.get(node.__html);
  if (cached) return cached;
  const srcs: string[] = [];
  for (const image of parseHtml(node.__html).body.querySelectorAll("img[src]")) {
    const src = image.getAttribute("src")?.trim();
    if (src) srcs.push(src);
  }
  if (keptAssetsCache.size > 64) keptAssetsCache.clear();
  keptAssetsCache.set(node.__html, srcs);
  return srcs;
}

/** The preview document: the kept HTML with images resolved, behind a policy that loads nothing else. */
function frameDocument(html: string, policy: RichTextImagePolicy | null) {
  const body = parseHtml(html).body;
  for (const image of body.querySelectorAll("img")) {
    const src = image.getAttribute("src") ?? "";
    const url = imagePreviewUrl(src, policy ?? { remoteImages: false });
    image.removeAttribute("srcset");
    if (url) image.setAttribute("src", url);
    else image.removeAttribute("src");
  }
  const images = policy?.remoteImages ? "data: blob: https: http:" : "data: blob:";
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${images}; font-src data:"><style>html{color-scheme:light;background:#fff;color:#1f2328;font:14px/1.45 system-ui,sans-serif;overflow:hidden auto}body{margin:0;padding:8px 12px;overflow-x:auto}img{max-width:100%;height:auto}:root[data-dark] img,:root[data-dark] video,:root[data-dark] [style*="background-image"]{filter:invert(1) hue-rotate(180deg)}</style></head><body>${body.innerHTML}</body></html>`; // tokens:allow the frame is a light mail page of its own, not themed
}

/** Whether the nearest appearance scope is dark, following changes. */
function useDarkScope(element: HTMLElement | null) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (!element) return;
    const read = () => setDark(element.closest("[data-mode]")?.getAttribute("data-mode") === "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(element.ownerDocument.documentElement, { attributes: true, attributeFilter: ["data-mode"], subtree: true });
    return () => observer.disconnect();
  }, [element]);
  return dark;
}

function KeptFrame({ html, title }: { html: string; title: string }) {
  const policy = useContext(ImagePolicyContext);
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
  const [height, setHeight] = useState<number>();
  const dark = useDarkScope(frame);
  const source = useMemo(() => frameDocument(html, policy), [html, policy]);
  const observer = useRef<ResizeObserver | null>(null);

  const measure = () => {
    const root = frame?.contentDocument?.documentElement;
    if (!root) return;
    root.toggleAttribute("data-dark", dark);
    setHeight(Math.ceil(root.getBoundingClientRect().height));
  };
  const load = () => {
    measure();
    const view = frame?.contentWindow as (Window & { ResizeObserver?: typeof ResizeObserver }) | null;
    const root = frame?.contentDocument?.documentElement;
    observer.current?.disconnect();
    if (view?.ResizeObserver && root) {
      observer.current = new view.ResizeObserver(measure);
      observer.current.observe(root);
    }
  };
  useEffect(() => () => observer.current?.disconnect(), []);
  useEffect(() => {
    frame?.contentDocument?.documentElement?.toggleAttribute("data-dark", dark);
  }, [frame, dark]);

  return (
    <iframe
      ref={setFrame}
      className="fa-rich-text-kept-frame"
      title={title}
      // No scripts, forms, popups or navigation; same origin only so the editor can measure it.
      sandbox="allow-same-origin"
      srcDoc={source}
      tabIndex={-1}
      data-dark={dark ? "" : undefined}
      style={height ? { height } : undefined}
      onLoad={load}
    />
  );
}

function KeptBlock({ nodeKey, html }: { nodeKey: NodeKey; html: string }) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [selected] = useLexicalNodeSelection(nodeKey);
  const messages = useMessages(richTextHtmlMessages);
  const remove = () =>
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (!node) return;
      const next = node.getNextSibling() ?? node.getPreviousSibling();
      node.remove();
      if ($isElementNode(next)) next.selectStart();
    });
  const editAsText = () =>
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (!$isHtmlBlockNode(node)) return;
      const blocks = $blocks($nodesFromBody(editor, parseHtml(node.__html).body, []));
      let previous: LexicalNode = node;
      for (const block of blocks) {
        previous.insertAfter(block);
        previous = block;
      }
      node.remove();
      const first = blocks[0];
      if ($isElementNode(first)) first.selectStart();
      $padKept();
    });
  return (
    <div className="fa-rich-text-kept-block" data-selected={selected ? "" : undefined}>
      {editable ? (
        <div className="fa-rich-text-kept-bar">
          <span className="fa-rich-text-kept-label">{messages.keptFormatting}</span>
          <Button variant="ghost" size="xs" tooltip={messages.editAsTextHint} onClick={editAsText}>
            {messages.editAsText}
          </Button>
          <Button variant="ghost" size="xs" icon={<IconTrash />} aria-label={messages.removeKept} onClick={remove} />
        </div>
      ) : null}
      <KeptFrame html={html} title={messages.keptPreview} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Import

/** Inline text styles the editor carries through: the ones a mail composer sets. */
const TEXT_STYLES = ["color", "background-color", "font-family", "font-size"] as const;
const SAFE_STYLE_VALUE = /^[^;{}<>\\]*$/;

function readTextStyle(style: CSSStyleDeclaration) {
  const kept: string[] = [];
  for (const property of TEXT_STYLES) {
    const value = style.getPropertyValue(property).trim();
    if (value && SAFE_STYLE_VALUE.test(value) && !/url\s*\(|expression/i.test(value)) kept.push(`${property}: ${value}`);
  }
  return kept;
}

function mergeStyle(current: string, added: string[]) {
  if (!added.length) return current;
  const map = new Map<string, string>();
  for (const part of [...current.split(";"), ...added]) {
    const [property, ...rest] = part.split(":");
    if (property?.trim() && rest.length) map.set(property.trim(), rest.join(":").trim());
  }
  return [...map].map(([property, value]) => `${property}: ${value}`).join("; ");
}

/** A span's formats and text styles, for its text. Replaces Lexical's span import, which drops styles. */
function styledText(style: CSSStyleDeclaration, extra: string[] = [], format?: TextFormatType): DOMConversionOutput {
  const decoration = style.textDecoration.split(" ");
  const formats: TextFormatType[] = [];
  if (format) formats.push(format);
  if (style.fontWeight === "700" || style.fontWeight === "bold") formats.push("bold");
  if (style.fontStyle === "italic") formats.push("italic");
  if (decoration.includes("underline")) formats.push("underline");
  if (decoration.includes("line-through")) formats.push("strikethrough");
  const styles = [...readTextStyle(style), ...extra];
  return {
    node: null,
    forChild: (node) => {
      if (!$isTextNode(node)) return node;
      for (const each of formats) if (!node.hasFormat(each)) node.toggleFormat(each);
      if (styles.length) node.setStyle(mergeStyle(node.getStyle(), styles));
      return node;
    },
  };
}

let keptStore: string[] = [];
let importRtl = false;

function isEditorRtl(editor?: LexicalEditor): boolean {
  const element = editor?.getRootElement() ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!element) return false;
  if (isRtl(element)) return true;
  return element.closest("[dir]")?.getAttribute("dir")?.toLowerCase() === "rtl";
}

const dimension = (value: string | null) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : undefined;
};

/** Read logical image alignment from mail-compatible physical float/align or block-auto styles. */
function readImageAlign(element: HTMLElement, rtl: boolean): RichTextImageAlign | undefined {
  const marked = element.getAttribute("data-glass-align");
  if (marked === "start" || marked === "center" || marked === "end") return marked;
  const float = element.style.float.trim().toLowerCase();
  const attr = element.getAttribute("align")?.trim().toLowerCase();
  if (float === "inline-start") return "start";
  if (float === "inline-end") return "end";
  if (float === "left" || (!float && attr === "left")) return rtl ? "end" : "start";
  if (float === "right" || (!float && attr === "right")) return rtl ? "start" : "end";
  const display = element.style.display.trim().toLowerCase();
  const marginLeft = element.style.marginLeft.trim().toLowerCase();
  const marginRight = element.style.marginRight.trim().toLowerCase();
  const marginInline = element.style.getPropertyValue("margin-inline").trim().toLowerCase();
  if (display === "block" && ((marginLeft === "auto" && marginRight === "auto") || marginInline === "auto")) {
    return "center";
  }
  return undefined;
}

/** Conversions the HTML format adds to the editor's own. */
export const HTML_IMPORT: DOMConversionMap = {
  [PRESERVE_TAG]: () => ({
    priority: 4,
    conversion: (element) => {
      const html = keptStore[Number((element as HTMLElement).dataset.index)];
      return { node: html === undefined ? null : new HtmlBlockNode(html) };
    },
  }),
  span: () => ({ priority: 1, conversion: (element) => styledText((element as HTMLElement).style) }),
  font: () => ({
    priority: 1,
    conversion: (element) => {
      const color = element.getAttribute("color");
      const face = element.getAttribute("face");
      const extra = [
        ...(color && /^#?[\w]+$/.test(color) ? [`color: ${color}`] : []),
        ...(face && SAFE_STYLE_VALUE.test(face) ? [`font-family: ${face}`] : []),
      ];
      return styledText((element as HTMLElement).style, extra);
    },
  }),
  img: () => ({
    priority: 1,
    conversion: (element) => {
      const src = element.getAttribute("src");
      if (!src) return { node: null };
      return {
        node: new MarkdownImageNode(
          src,
          element.getAttribute("alt") ?? "",
          element.getAttribute("title") ?? undefined,
          undefined,
          dimension(element.getAttribute("width")),
          dimension(element.getAttribute("height")),
          readImageAlign(element as HTMLElement, importRtl),
        ),
      };
    },
  }),
};

const IMAGE_MARK = "\u2060\u200b\u2060";

function $withoutMarks(nodes: LexicalNode[]): LexicalNode[] {
  const visit = (node: LexicalNode) => {
    if ($isTextNode(node) && node.getTextContent().includes(IMAGE_MARK)) {
      const text = node.getTextContent().split(IMAGE_MARK).join("");
      if (text) node.setTextContent(text);
      else node.remove();
    } else if ($isElementNode(node)) node.getChildren().forEach(visit);
  };
  nodes.forEach(visit);
  return nodes.filter((node) => !($isTextNode(node) && node.getTextContent().includes(IMAGE_MARK)) && (!$isTextNode(node) || node.getTextContent() !== ""));
}

function $nodesFromBody(editor: LexicalEditor, body: HTMLElement, kept: string[]) {
  keptStore = kept;
  importRtl = isEditorRtl(editor);
  try {
    return $generateNodesFromDOM(editor, body);
  } finally {
    keptStore = [];
    importRtl = false;
  }
}

/** Elements the editable HTML import represents without losing semantics. */
const EDITABLE_ELEMENTS = new Set([
  PRESERVE_TAG,
  "p",
  "div",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "pre",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "strike",
  "code",
  "sub",
  "sup",
  "mark",
  "a",
  "img",
  "span",
  "font",
]);
const INLINE_STYLE_ELEMENTS = new Set(["span", "font"]);
const BLOCK_STYLE_ELEMENTS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "li"]);
const INLINE_STYLES = new Set([
  "color",
  "background-color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-decoration",
  "text-decoration-line",
]);
const BLOCK_STYLES = new Set(["text-align", "margin-left", "padding-inline-start"]);

/** Record elements, unsafe link targets and inline CSS outside kept blocks that editable import drops. */
// The styles an aligned image's export writes, which import reads back as its alignment.
const IMAGE_ALIGN_STYLE = /^(display|float|margin(-(top|right|bottom|left|inline|block)(-(start|end))?)?)$/;

function collectEditableDiscards(body: HTMLElement, dropped: HtmlDiscardCollector, rtl: boolean) {
  for (const element of body.querySelectorAll("*")) {
    const tag = element.localName;
    if (tag === PRESERVE_TAG) continue;
    if (!EDITABLE_ELEMENTS.has(tag)) dropped.elements.add(tag);
    const aligned = tag === "img" && Boolean(readImageAlign(element as HTMLElement, rtl));
    const rawStyle = element.getAttribute("style");
    if (rawStyle) {
      for (const part of rawStyle.split(";")) {
        const colon = part.indexOf(":");
        if (colon <= 0) continue;
        const property = part.slice(0, colon).trim().toLowerCase();
        const value = part.slice(colon + 1).trim();
        if (!property || !value) continue;
        if (aligned && IMAGE_ALIGN_STYLE.test(property)) continue;
        if (INLINE_STYLE_ELEMENTS.has(tag) && INLINE_STYLES.has(property)) {
          if (
            (TEXT_STYLES as readonly string[]).includes(property) &&
            (!SAFE_STYLE_VALUE.test(value) || /url\s*\(|expression/i.test(value))
          )
            dropped.styles.add(property);
        } else if (BLOCK_STYLE_ELEMENTS.has(tag) && BLOCK_STYLES.has(property)) {
          // Kept by block import/export.
        } else {
          dropped.styles.add(property);
        }
      }
    }
    if (tag === "a") {
      const href = element.getAttribute("href");
      if (href && !isSafeRichTextUrl(href)) dropped.attributes.add("href");
    }
  }
}

/** Clean, mark preserved elements and convert an HTML fragment into editor nodes. */
export function $importHtmlNodes(editor: LexicalEditor, html: string, source: RichTextHtmlSource, options: HtmlOptions) {
  const dropped = options.onDiscard ? createDiscardCollector() : undefined;
  const body = cleanHtml(html, source, options.sanitizeHtml, dropped);
  const kept = markPreserved(body, options.preserve);
  const rtl = isEditorRtl(editor);
  // A paragraph centred solely around one image represents a centred image, not a centred
  // text block: transfer the alignment to the image so clearing it leaves a plain paragraph.
  for (const paragraph of body.querySelectorAll("p")) {
    if (paragraph.style.textAlign.trim().toLowerCase() !== "center") continue;
    const meaningful = [...paragraph.childNodes].filter(
      (child) => !(child.nodeType === 3 && !child.textContent?.trim()),
    );
    if (meaningful.length !== 1) continue;
    const only = meaningful[0];
    if (only && only.nodeType === 1 && (only as Element).localName === "img") {
      const image = only as HTMLElement;
      if (!readImageAlign(image, rtl)) image.setAttribute("data-glass-align", "center");
      paragraph.style.removeProperty("text-align");
    }
  }
  if (dropped) {
    collectEditableDiscards(body, dropped, rtl);
    const report = toDiscardReport(source, dropped);
    if (report) options.onDiscard?.(report);
  }
  // Lexical drops a space beside an image, which has no text to show the line goes on: give
  // each image a marker character to stand for it, and take the markers out afterwards.
  for (const image of body.querySelectorAll("img")) {
    const span = body.ownerDocument.createElement("span");
    image.replaceWith(span);
    span.append(image, IMAGE_MARK);
  }
  return $withoutMarks($nodesFromBody(editor, body, kept));
}

const isBlock = (node: LexicalNode) =>
  ($isElementNode(node) && !node.isInline()) || ($isDecoratorNode(node) && !node.isInline());

/** Gather runs of inline nodes into paragraphs, so the root only holds blocks. */
export function $blocks(nodes: LexicalNode[]): LexicalNode[] {
  const blocks: LexicalNode[] = [];
  let paragraph: ElementNode | null = null;
  for (const node of nodes) {
    if (isBlock(node)) {
      paragraph = null;
      blocks.push(node);
      continue;
    }
    if (!paragraph) {
      paragraph = $createParagraphNode();
      blocks.push(paragraph);
    }
    paragraph.append(node);
  }
  return blocks;
}

/** A caret needs a paragraph before the first kept block, after the last, and between two. */
export function $padKept() {
  const root = $getRoot();
  const children = root.getChildren();
  children.forEach((child, index) => {
    if (!$isHtmlBlockNode(child)) return;
    if (index === 0) child.insertBefore($createParagraphNode());
    const next = child.getNextSibling();
    if (!next || $isHtmlBlockNode(next)) child.insertAfter($createParagraphNode());
  });
}

/** Replace the document with an HTML fragment. */
export function $replaceWithHtml(editor: LexicalEditor, html: string, options: HtmlOptions) {
  options.importedRtl = isEditorRtl(editor);
  const root = $getRoot();
  root.clear();
  const blocks = $blocks($importHtmlNodes(editor, html, "value", options));
  if (blocks.length) root.append(...blocks);
  else root.append($createParagraphNode());
  $padKept();
}

/** Insert an HTML fragment after the block holding the caret (or at the end), leaving the caret where it is. */
export function $insertHtmlAfterCaret(editor: LexicalEditor, html: string, options: HtmlOptions & { keep?: boolean }) {
  let nodes: LexicalNode[];
  if (options.keep) {
    const dropped = options.onDiscard ? createDiscardCollector() : undefined;
    const body = cleanHtml(html, "insert", options.sanitizeHtml, dropped);
    if (dropped) {
      const report = toDiscardReport("insert", dropped);
      if (report) options.onDiscard?.(report);
    }
    nodes = [new HtmlBlockNode(body.innerHTML)];
  } else {
    nodes = $importHtmlNodes(editor, html, "insert", options);
  }
  const blocks = $blocks(nodes);
  const selection = $getSelection();
  const anchor = $isRangeSelection(selection) ? selection.anchor.getNode().getTopLevelElement() : null;
  if (anchor) {
    let previous: LexicalNode = anchor;
    for (const block of blocks) {
      previous.insertAfter(block);
      previous = block;
    }
  } else $getRoot().append(...blocks);
  $padKept();
}

// ---------------------------------------------------------------------------------------------
// Export

const escapeText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ /g, "&nbsp;");
const escapeAttribute = (value: string) => escapeText(value).replace(/"/g, "&quot;");

const FORMAT_TAGS: [TextFormatType, string][] = [
  ["code", "code"],
  ["bold", "strong"],
  ["italic", "em"],
  ["underline", "u"],
  ["strikethrough", "s"],
  ["subscript", "sub"],
  ["superscript", "sup"],
  ["highlight", "mark"],
];

function exportText(node: LexicalNode) {
  if (!$isTextNode(node)) return "";
  let html = escapeText(node.getTextContent());
  for (const [format, tag] of FORMAT_TAGS) if (node.hasFormat(format)) html = `<${tag}>${html}</${tag}>`;
  const style = node.getStyle().trim();
  return style ? `<span style="${escapeAttribute(style)}">${html}</span>` : html;
}

/**
 * Mail-client alignment attributes for an image:
 * - Centred images emit `style="display: block; margin: 0 auto"` on the `<img>` (and when the
 *   image is the sole child of an unaligned `<p>`, `text-align: center` on that `<p>`). Modern
 *   mail clients (Gmail, Apple Mail, Outlook web, Thunderbird) honour block + auto margins even
 *   beside text, while classic Windows Outlook ignores `margin: auto` on images and honours
 *   `<p style="text-align: center">`. Physical `margin: 0 auto` is used rather than
 *   `margin-inline: auto` because older mail clients drop CSS logical properties.
 * - Start and end map to physical `left` / `right` for the editor's reading direction (`rtl`),
 *   emitting both `align` (classic Outlook) and `float` + physical margin (Gmail, Apple Mail,
 *   webmail), and round-tripping back to `start` / `end` on import in the same direction.
 */
function imageAlignAttributes(align: RichTextImageAlign | undefined, rtl: boolean): string[] {
  if (!align || align === "inline") return [];
  if (align === "center") return ['style="display: block; margin: 0 auto"'];
  const side = (align === "start") !== rtl ? "left" : "right";
  const margin = side === "left" ? "0 12px 8px 0" : "0 0 8px 12px"; // tokens:allow exported mail HTML has no theme tokens
  return [`align="${side}"`, `style="float: ${side}; margin: ${margin}"`];
}

function exportInline(nodes: LexicalNode[], rtl: boolean): string {
  let html = "";
  for (const node of nodes) {
    if ($isTextNode(node)) html += exportText(node);
    else if ($isLineBreakNode(node)) html += "<br>";
    else if ($isMarkdownImageNode(node)) {
      const attributes = [
        `src="${escapeAttribute(node.__url)}"`,
        `alt="${escapeAttribute(node.__alt)}"`,
        node.__title ? `title="${escapeAttribute(node.__title)}"` : "",
        node.__width ? `width="${node.__width}"` : "",
        node.__height ? `height="${node.__height}"` : "",
        ...imageAlignAttributes(node.__align, rtl),
      ].filter(Boolean);
      html += `<img ${attributes.join(" ")}>`;
    } else if ($isLinkNode(node)) {
      const inner = exportInline(node.getChildren(), rtl);
      const url = node.getURL();
      const title = node.getTitle();
      html += isSafeRichTextUrl(url)
        ? `<a href="${escapeAttribute(url)}"${title ? ` title="${escapeAttribute(title)}"` : ""}>${inner}</a>`
        : inner;
    } else if ($isElementNode(node)) html += exportInline(node.getChildren(), rtl);
  }
  return html;
}

function blockStyle(node: ElementNode, alignOverride?: string) {
  const styles: string[] = [];
  const align = alignOverride ?? node.getFormatType();
  if (align && align !== "left" && align !== "start") styles.push(`text-align: ${align}`);
  // A list item's indent is its nesting, which the nested list already says.
  const indent = $isListItemNode(node) ? 0 : node.getIndent();
  if (indent) styles.push(`margin-left: ${indent * 40}px`);
  return styles.length ? ` style="${styles.join("; ")}"` : "";
}

function exportList(list: ListNode, rtl: boolean): string {
  const type = list.getListType();
  const tag = type === "number" ? "ol" : "ul";
  const start = type === "number" && list.getStart() !== 1 ? ` start="${list.getStart()}"` : "";
  const check = type === "check" ? ' data-is-checklist="1"' : "";
  const items: string[] = [];
  for (const item of list.getChildren()) {
    if (!$isListItemNode(item)) continue;
    const children = item.getChildren();
    const nested = children.length === 1 && $isListNode(children[0]) ? children[0] : null;
    if (nested && items.length) {
      // Lexical keeps a nested list in an item of its own; HTML puts it inside the previous item.
      items[items.length - 1] = items[items.length - 1]!.replace(/<\/li>$/, `${exportList(nested, rtl)}</li>`);
      continue;
    }
    const checked = type === "check" ? ` aria-checked="${item.getChecked() ? "true" : "false"}"` : "";
    const inner = children.map((child) => ($isListNode(child) ? exportList(child, rtl) : exportInline([child], rtl))).join("");
    items.push(`<li${checked}${blockStyle(item)}>${inner}</li>`);
  }
  return `<${tag}${start}${check}>${items.join("")}</${tag}>`;
}

function exportBlock(node: LexicalNode, rtl: boolean): string {
  if ($isHtmlBlockNode(node)) return node.__html;
  if ($isListNode(node)) return exportList(node, rtl);
  if ($isCodeNode(node)) return `<pre><code>${escapeText(node.getTextContent())}</code></pre>`;
  if (!$isElementNode(node)) return "";
  const inner = exportInline(node.getChildren(), rtl);
  if ($isHeadingNode(node)) return `<${node.getTag()}${blockStyle(node)}>${inner}</${node.getTag()}>`;
  if ($isQuoteNode(node)) return `<blockquote${blockStyle(node)}>${inner || "<br>"}</blockquote>`;
  if ($isParagraphNode(node)) {
    const children = node.getChildren();
    const soleCenteredImage =
      !node.getFormatType() &&
      children.length === 1 &&
      $isMarkdownImageNode(children[0]) &&
      children[0].__align === "center";
    return `<p${soleCenteredImage ? blockStyle(node, "center") : blockStyle(node)}>${inner || "<br>"}</p>`;
  }
  return `<div>${inner}</div>`;
}

/** The document as an HTML fragment: no editor classes, theme, placeholders or selection markup. */
export function $exportHtml(editor?: LexicalEditor): string {
  const rtl = isEditorRtl(editor);
  const children = $getRoot().getChildren();
  // An empty document (or one holding only transient upload placeholders) is an empty string.
  if (
    children.length === 1 &&
    $isParagraphNode(children[0]) &&
    children[0].getTextContentSize() === 0 &&
    children[0].getChildren().every($isUploadNode)
  )
    return "";
  return children.map((child) => exportBlock(child, rtl)).join("");
}

// ---------------------------------------------------------------------------------------------
// Paste

/**
 * Initial import runs before the editable element mounts, so a scoped `<div dir="rtl">`
 * ancestor is not yet visible to `isEditorRtl`. Re-import once on mount if direction differs.
 */
export function HtmlRtlSyncPlugin({ value, options }: { value: string; options: { current: HtmlOptions } }) {
  const [editor] = useLexicalComposerContext();
  useLayoutEffect(() => {
    const rtl = isEditorRtl(editor);
    if (options.current.importedRtl === rtl) return;
    editor.update(
      () => {
        $replaceWithHtml(editor, value, options.current);
        $setSelection(null);
      },
      { tag: ["glass-rich-text-source", SKIP_DOM_SELECTION_TAG], discrete: true },
    );
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
  }, [editor, options, value]);
  return null;
}

/** Pasted HTML goes through the same cleaning and preservation as the value. */
export function HtmlPastePlugin({ options }: { options: { current: HtmlOptions } }) {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
          const data = "clipboardData" in event ? event.clipboardData : null;
          // A copy from this editor carries its own nodes; let Lexical paste those.
          if (!data || data.types.includes("application/x-lexical-editor")) return false;
          const html = data.getData("text/html");
          if (!html) return false;
          event.preventDefault();
          editor.update(() => {
            // A paste that lands before the caret is placed goes at the end, never nowhere.
            const selection = $getSelection() ?? ($getRoot().selectEnd(), $getSelection());
            if (!selection) return;
            $insertGeneratedNodes(editor, $importHtmlNodes(editor, html, "paste", options.current), selection);
            $padKept();
          });
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
    [editor, options],
  );
  return null;
}
