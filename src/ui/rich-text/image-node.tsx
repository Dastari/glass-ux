import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import {
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isNodeSelection,
  $isTextNode,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  KEY_DOWN_COMMAND,
  KEY_ENTER_COMMAND,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
} from "lexical";
import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { readingKey } from "../../lib/direction.js";
import { useMessages } from "../../lib/i18n/index.js";
import { richTextHtmlMessages } from "./html-messages.js";
import type { RichTextAttachment } from "./rich-text.js";
import { isSafeRichTextUrl } from "./urls.js";

/** Alignment of an inline image in the HTML format. */
export type RichTextImageAlign = "inline" | "start" | "center" | "end";

/** Minimum width in CSS pixels an edited image may be resized to. */
export const MIN_IMAGE_WIDTH = 48;

const KEYBOARD_RESIZE_STEP = 16;

const LazyImageEditor = /* @__PURE__ */ lazy(() => import("./image-editor.js"));

type SerializedImage = SerializedLexicalNode & {
  url: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
  id?: string;
  align?: RichTextImageAlign;
};

const escapeLabel = (value: string) =>
  value.replace(/([\\[\]])/g, "\\$1").replace(/\r?\n/g, " ");

/**
 * How the HTML format shows images: a host resolver for `cid:` and other references, and
 * whether remote images load. Absent in the Markdown format, which shows safe URLs directly.
 */
export interface RichTextImagePolicy {
  resolveImage?: (src: string) => string | undefined;
  remoteImages: boolean;
}
export const ImagePolicyContext = /* @__PURE__ */ createContext<RichTextImagePolicy | null>(null);

/** Editor-level capabilities read by selected image controls (format and upload adapter). */
export interface RichTextImageEditorContext {
  format: "markdown" | "html";
  uploadAttachment?: (file: File) => Promise<RichTextAttachment>;
  attachmentAccept?: string;
  onAttachmentError?: (error: unknown) => void;
  isImageUrl: (url: string) => boolean;
}
export const ImageEditorContext = /* @__PURE__ */ createContext<RichTextImageEditorContext | null>(null);

/** The address an image is shown from, or null when it stays a placeholder. */
export function imagePreviewUrl(src: string, policy: RichTextImagePolicy | null): string | null {
  if (!policy) return isSafeRichTextUrl(src, true) ? src : null;
  const resolved = policy.resolveImage?.(src);
  if (resolved) return resolved;
  if (/^https?:/i.test(src)) return policy.remoteImages && isSafeRichTextUrl(src, true) ? src : null;
  return /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp);base64,/i.test(src) ? src : null;
}

/** Inner content width of the enclosing editable surface, or null when layout has no box. */
export function editorContentWidth(element: Element | null): number | null {
  const editable = element?.closest(".fa-rich-text-editable");
  if (!editable) return null;
  const style = getComputedStyle(editable);
  const padStart = Number.parseFloat(style.paddingInlineStart || style.paddingLeft) || 0;
  const padEnd = Number.parseFloat(style.paddingInlineEnd || style.paddingRight) || 0;
  const inner = editable.clientWidth - padStart - padEnd;
  return inner > 0 ? Math.floor(inner) : null;
}

/** Intrinsic or current aspect ratio (width / height) for proportional resizing. */
export function imageAspectRatio(
  natural: { width: number; height: number } | null,
  width: number | undefined,
  height: number | undefined,
  img: HTMLImageElement | null,
): number | null {
  if (natural && natural.width > 0 && natural.height > 0) return natural.width / natural.height;
  if (width && height && width > 0 && height > 0) return width / height;
  if (img) {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) return img.naturalWidth / img.naturalHeight;
    const rect = img.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return rect.width / rect.height;
  }
  return null;
}

/** Best available pixel width for the image before a resize step. */
export function currentImageWidth(
  width: number | undefined,
  natural: { width: number; height: number } | null,
  img: HTMLImageElement | null,
): number {
  if (width && width > 0) return width;
  if (img) {
    const rect = img.getBoundingClientRect();
    if (rect.width > 0) return Math.round(rect.width);
    if (img.naturalWidth > 0) return img.naturalWidth;
  }
  if (natural && natural.width > 0) return natural.width;
  return MIN_IMAGE_WIDTH;
}

/** Clamp a requested width between the sensible minimum and the editor's content width, keeping aspect ratio. */
export function computeProportionalSize(
  desiredWidth: number,
  ratio: number | null,
  maxWidth: number | null,
): { width: number; height: number | undefined } {
  const upper = maxWidth && maxWidth > 0 ? Math.max(MIN_IMAGE_WIDTH, maxWidth) : Number.POSITIVE_INFINITY;
  const clamped = Math.max(MIN_IMAGE_WIDTH, Math.min(upper, Math.round(desiredWidth)));
  const height = ratio && ratio > 0 ? Math.max(1, Math.round(clamped / ratio)) : undefined;
  return { width: clamped, height };
}

/** Remove an image node and leave the caret where the image was. */
export function $removeImageNode(nodeKey: NodeKey): boolean {
  const node = $getNodeByKey(nodeKey);
  if (!$isMarkdownImageNode(node)) return false;
  const previous = node.getPreviousSibling();
  const next = node.getNextSibling();
  const parent = node.getParent();
  const index = node.getIndexWithinParent();
  node.remove();
  if ($isTextNode(previous)) previous.selectEnd();
  else if ($isTextNode(next)) next.selectStart();
  else if ($isElementNode(parent)) parent.select(index, index);
  return true;
}

interface ImageViewProps {
  nodeKey: NodeKey;
  url: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
  align?: RichTextImageAlign;
  markdown: string;
}

function ImageView({
  nodeKey,
  url,
  alt,
  title,
  width,
  height,
  align,
  markdown,
}: ImageViewProps) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [selected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const policy = useContext(ImagePolicyContext);
  const editorContext = useContext(ImageEditorContext);
  const messages = useMessages(richTextHtmlMessages);
  const frameRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const altInputRef = useRef<HTMLInputElement>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const previewUrl = imagePreviewUrl(url, policy);
  const isHtml = (editorContext?.format ?? (policy ? "html" : "markdown")) === "html";
  const showControls = selected && editable;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    } else if (!previewUrl) {
      setNaturalSize(null);
    }
  }, [previewUrl]);

  useEffect(() => {
    const isSoleSelection = () => {
      const selection = $getSelection();
      return $isNodeSelection(selection) && selection.has(nodeKey) && selection.getNodes().length === 1;
    };
    const cleanup = [
      editor.registerCommand(
        CLICK_COMMAND,
        (event) => {
          if (!editor.isEditable()) return false;
          const target = event.target;
          if (!(target instanceof Node) || !frameRef.current?.contains(target)) return false;
          if (target instanceof Element && target.closest(".fa-rich-text-image-handle")) return true;
          event.preventDefault();
          if (!event.shiftKey) clearSelection();
          setSelected(true);
          editor.getRootElement()?.focus({ preventScroll: true });
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        KEY_DELETE_COMMAND,
        (event) => {
          if (!selected || !editor.isEditable() || !isSoleSelection()) return false;
          event.preventDefault();
          $removeImageNode(nodeKey);
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        KEY_BACKSPACE_COMMAND,
        (event) => {
          if (!selected || !editor.isEditable() || !isSoleSelection()) return false;
          event.preventDefault();
          $removeImageNode(nodeKey);
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event) => {
          if (!selected || !editor.isEditable() || !isSoleSelection()) return false;
          event?.preventDefault();
          altInputRef.current?.focus();
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        KEY_DOWN_COMMAND,
        (event) => {
          if (!selected || !editor.isEditable() || !isHtml || !isSoleSelection()) return false;
          if (!event.shiftKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return false;
          const root = editor.getRootElement();
          const key = root ? readingKey(event.key, root) : event.key;
          const step = key === "ArrowRight" ? KEYBOARD_RESIZE_STEP : -KEYBOARD_RESIZE_STEP;
          const base = currentImageWidth(width, naturalSize, imgRef.current);
          const ratio = imageAspectRatio(naturalSize, width, height, imgRef.current);
          const maxW = editorContentWidth(frameRef.current);
          const next = computeProportionalSize(base + step, ratio, maxW);
          event.preventDefault();
          const node = $getNodeByKey(nodeKey);
          if ($isMarkdownImageNode(node)) node.setDimensions(next.width, next.height);
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
    ];
    return () => cleanup.forEach((remove) => remove());
  }, [clearSelection, editor, height, isHtml, naturalSize, nodeKey, selected, setSelected, width]);

  return (
    <span
      ref={frameRef}
      className="fa-rich-text-image-frame"
      data-selected={showControls ? "" : undefined}
      data-editable={editable ? "" : undefined}
    >
      {previewUrl ? (
        <img
          ref={imgRef}
          src={previewUrl}
          alt={alt}
          title={title}
          width={width}
          height={height}
          loading="lazy"
          draggable={false}
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
            }
          }}
        />
      ) : !policy ? (
        <span className="fa-rich-text-image-blocked">{markdown}</span>
      ) : (
        <span className="fa-rich-text-image-blocked" data-placeholder="">
          {alt ? messages.imageNotShownNamed(alt) : messages.imageNotShown}
        </span>
      )}
      {showControls ? (
        <Suspense fallback={null}>
          <LazyImageEditor
            nodeKey={nodeKey}
            alt={alt}
            width={width}
            height={height}
            align={align ?? "inline"}
            isHtml={isHtml}
            hasPreview={Boolean(previewUrl)}
            naturalSize={naturalSize}
            frameRef={frameRef}
            imgRef={imgRef}
            altInputRef={altInputRef}
            clearSelection={clearSelection}
          />
        </Suspense>
      ) : null}
    </span>
  );
}

/** Internal inline image; its source is kept even when its URL cannot be displayed. */
export class MarkdownImageNode extends DecoratorNode<ReactNode> {
  __url: string;
  __alt: string;
  __title?: string;
  __width?: number;
  __height?: number;
  __id?: string;
  __align?: RichTextImageAlign;

  static override getType() {
    return "glass-markdown-image";
  }
  static override clone(node: MarkdownImageNode) {
    return new MarkdownImageNode(
      node.__url,
      node.__alt,
      node.__title,
      node.__key,
      node.__width,
      node.__height,
      node.__align,
      node.__id,
    );
  }
  static override importJSON(node: SerializedImage) {
    return new MarkdownImageNode(
      node.url,
      node.alt,
      node.title,
      undefined,
      node.width,
      node.height,
      node.align,
      node.id,
    );
  }
  constructor(
    url: string,
    alt: string,
    title?: string,
    key?: NodeKey,
    width?: number,
    height?: number,
    align?: RichTextImageAlign,
    id?: string,
  ) {
    super(key);
    this.__url = url;
    this.__alt = alt;
    this.__title = title;
    this.__width = width;
    this.__height = height;
    this.__id = id;
    this.__align = align && align !== "inline" ? align : undefined;
  }
  setAlt(alt: string) {
    const writable = this.getWritable();
    writable.__alt = alt;
    return writable;
  }
  setDimensions(width: number | undefined, height: number | undefined) {
    const writable = this.getWritable();
    writable.__width = width;
    writable.__height = height;
    return writable;
  }
  setAlign(align: RichTextImageAlign | undefined) {
    const writable = this.getWritable();
    writable.__align = align && align !== "inline" ? align : undefined;
    return writable;
  }
  replaceSource(url: string, alt: string, id?: string) {
    const writable = this.getWritable();
    writable.__url = url;
    writable.__id = id;
    writable.__alt = alt;
    writable.__width = undefined;
    writable.__height = undefined;
    return writable;
  }
  override createDOM() {
    const element = document.createElement("span");
    element.className = "fa-rich-text-image";
    element.contentEditable = "false";
    if (this.__align && this.__align !== "inline") element.dataset.align = this.__align;
    return element;
  }
  override updateDOM(prevNode: MarkdownImageNode, dom: HTMLElement) {
    if (prevNode.__align !== this.__align) {
      if (this.__align && this.__align !== "inline") dom.dataset.align = this.__align;
      else delete dom.dataset.align;
    }
    return false;
  }
  override isInline() {
    return true;
  }
  override isKeyboardSelectable() {
    return true;
  }
  override exportJSON(): SerializedImage {
    return {
      ...super.exportJSON(),
      type: "glass-markdown-image",
      version: 1,
      url: this.__url,
      alt: this.__alt,
      title: this.__title,
      ...(this.__width ? { width: this.__width } : {}),
      ...(this.__height ? { height: this.__height } : {}),
      ...(this.__id !== undefined ? { id: this.__id } : {}),
      ...(this.__align ? { align: this.__align } : {}),
    };
  }
  toMarkdown() {
    const url = this.__url.replace(/([\\<>])/g, "\\$1");
    const title = this.__title
      ? ` "${this.__title.replace(/([\\"])/g, "\\$1")}"`
      : "";
    return `![${escapeLabel(this.__alt)}](<${url}>${title})`;
  }
  override getTextContent() {
    return this.toMarkdown();
  }
  override decorate() {
    return (
      <ImageView
        nodeKey={this.__key}
        url={this.__url}
        alt={this.__alt}
        title={this.__title}
        width={this.__width}
        height={this.__height}
        align={this.__align}
        markdown={this.toMarkdown()}
      />
    );
  }
}

export function $isMarkdownImageNode(
  node: LexicalNode | null | undefined,
): node is MarkdownImageNode {
  return node instanceof MarkdownImageNode;
}
