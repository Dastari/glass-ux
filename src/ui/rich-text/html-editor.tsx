import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_RICH_TEXT_PRESERVE } from "./html.js";
import {
  $exportHtml,
  $insertHtmlAfterCaret,
  $replaceWithHtml,
  HTML_IMPORT,
  HtmlBlockNode,
  HtmlPastePlugin,
  HtmlRtlSyncPlugin,
  type HtmlOptions,
} from "./html-format.js";
import { ImagePolicyContext } from "./image-node.js";
import { RichTextEngine, type EditorFormat } from "./rich-text-editor.js";
import type { RichTextInputProps } from "./rich-text.js";
import { isSafeRichTextUrl } from "./urls.js";

const CID = /^cid:[^\s<>"']+$/i;

/** Lazy internal engine for the HTML format; Markdown documents never load it. */
export default function RichTextHtmlEditor({
  sanitizeHtml,
  preserve = DEFAULT_RICH_TEXT_PRESERVE,
  resolveImage,
  remoteImages = false,
  ...props
}: RichTextInputProps) {
  const options = useRef<HtmlOptions>({ sanitizeHtml, preserve });
  useEffect(() => {
    options.current = { ...options.current, sanitizeHtml, preserve };
  }, [sanitizeHtml, preserve]);
  const [format] = useState<EditorFormat>(() => ({
    kind: "html",
    nodes: [HtmlBlockNode],
    html: { import: HTML_IMPORT },
    $import: (editor, value) => $replaceWithHtml(editor, value, options.current),
    $export: $exportHtml,
    isImageUrl: (url) => isSafeRichTextUrl(url, true) || CID.test(url),
    $insertHtml: (editor, html, { preserve: keep }) => $insertHtmlAfterCaret(editor, html, { ...options.current, keep }),
  }));
  const policy = useMemo(() => ({ resolveImage, remoteImages }), [resolveImage, remoteImages]);
  return (
    <ImagePolicyContext.Provider value={policy}>
      <RichTextEngine {...props} format={format}>
        <HtmlRtlSyncPlugin value={props.value ?? ""} options={options} />
        <HtmlPastePlugin options={options} />
      </RichTextEngine>
    </ImagePolicyContext.Provider>
  );
}
