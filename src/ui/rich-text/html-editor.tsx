import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_RICH_TEXT_PRESERVE, type RichTextDiscardReport } from "./html.js";
import {
  $exportHtml,
  $insertHtmlAfterCaret,
  $replaceWithHtml,
  extractHtmlBlockAssets,
  HTML_IMPORT,
  HtmlBlockNode,
  HtmlPastePlugin,
  HtmlRtlSyncPlugin,
  type HtmlOptions,
} from "./html-format.js";
import { HtmlStyleControls } from "./html-style-controls.js";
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
  onDiscard,
  ...props
}: RichTextInputProps) {
  const mounted = useRef(false);
  const pendingDiscard = useRef<RichTextDiscardReport | null>(null);
  const onDiscardRef = useRef(onDiscard);
  onDiscardRef.current = onDiscard;
  const emitDiscard = (report: RichTextDiscardReport) => {
    if (!onDiscardRef.current) return;
    // Initial editorState runs during render: defer its report until commit so hosts can setState.
    if (mounted.current) onDiscardRef.current(report);
    else pendingDiscard.current = report;
  };
  useEffect(() => {
    mounted.current = true;
    if (pendingDiscard.current) {
      const report = pendingDiscard.current;
      pendingDiscard.current = null;
      onDiscardRef.current?.(report);
    }
    return () => {
      mounted.current = false;
    };
  }, []);
  const options = useRef<HtmlOptions>({ sanitizeHtml, preserve, onDiscard: onDiscard ? emitDiscard : undefined });
  // Keep fields the engine records on it (the direction of the last import) across renders.
  options.current = { ...options.current, sanitizeHtml, preserve, onDiscard: onDiscard ? emitDiscard : undefined };
  const [format] = useState<EditorFormat>(() => ({
    kind: "html",
    nodes: [HtmlBlockNode],
    html: { import: HTML_IMPORT },
    $import: (editor, value) => $replaceWithHtml(editor, value, options.current),
    $export: $exportHtml,
    isImageUrl: (url) => isSafeRichTextUrl(url, true) || CID.test(url),
    $insertHtml: (editor, html, { preserve: keep }) => $insertHtmlAfterCaret(editor, html, { ...options.current, keep }),
    toolbarExtra: ({ disabled, restore }) => <HtmlStyleControls disabled={disabled} restore={restore} />,
    extractNodeAssets: extractHtmlBlockAssets,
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
