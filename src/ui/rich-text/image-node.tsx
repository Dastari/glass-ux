import {
  DecoratorNode,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
} from "lexical";
import { createContext, useContext, type ReactNode } from "react";
import { useMessages } from "../../lib/i18n/index.js";
import { richTextHtmlMessages } from "./html-messages.js";
import { isSafeRichTextUrl } from "./urls.js";

type SerializedImage = SerializedLexicalNode & {
  url: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
  id?: string;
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

/** The address an image is shown from, or null when it stays a placeholder. */
export function imagePreviewUrl(src: string, policy: RichTextImagePolicy | null): string | null {
  if (!policy) return isSafeRichTextUrl(src, true) ? src : null;
  const resolved = policy.resolveImage?.(src);
  if (resolved) return resolved;
  if (/^https?:/i.test(src)) return policy.remoteImages && isSafeRichTextUrl(src, true) ? src : null;
  return /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp);base64,/i.test(src) ? src : null;
}

function ImageView({ node }: { node: MarkdownImageNode }) {
  const policy = useContext(ImagePolicyContext);
  const messages = useMessages(richTextHtmlMessages);
  const url = imagePreviewUrl(node.__url, policy);
  if (url)
    return (
      <img
        src={url}
        alt={node.__alt}
        title={node.__title}
        width={node.__width}
        height={node.__height}
        loading="lazy"
        draggable={false}
      />
    );
  if (!policy) return <span className="fa-rich-text-image-blocked">{node.toMarkdown()}</span>;
  return (
    <span className="fa-rich-text-image-blocked" data-placeholder="">
      {node.__alt ? messages.imageNotShownNamed(node.__alt) : messages.imageNotShown}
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
      node.__id,
    );
  }
  static override importJSON(node: SerializedImage) {
    return new MarkdownImageNode(node.url, node.alt, node.title, undefined, node.width, node.height, node.id);
  }
  constructor(url: string, alt: string, title?: string, key?: NodeKey, width?: number, height?: number, id?: string) {
    super(key);
    this.__url = url;
    this.__alt = alt;
    this.__title = title;
    this.__width = width;
    this.__height = height;
    this.__id = id;
  }
  override createDOM() {
    const element = document.createElement("span");
    element.className = "fa-rich-text-image";
    return element;
  }
  override updateDOM() {
    return false;
  }
  override isInline() {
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
    return <ImageView node={this} />;
  }
}

export function $isMarkdownImageNode(
  node: LexicalNode | null | undefined,
): node is MarkdownImageNode {
  return node instanceof MarkdownImageNode;
}
