import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getNodeByKey,
  REDO_COMMAND,
  UNDO_COMMAND,
  type NodeKey,
} from "lexical";
import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import {
  IconAlignCenter,
  IconAlignEnd,
  IconAlignStart,
  IconReplace,
  IconTrash,
  IconWrapText,
} from "../../icons/generated/icons.js";
import { isRtl, readingKey } from "../../lib/direction.js";
import { useMessages } from "../../lib/i18n/index.js";
import { Button, useActionFeedback } from "../button/index.js";
import { Checkbox } from "../checkbox/index.js";
import { Field } from "../field/index.js";
import { Input } from "../input/index.js";
import { Popover } from "../popover/index.js";
import { Segmented, type SegmentedOption } from "../segmented/index.js";
import { toast } from "../toast/index.js";
import { richTextHtmlMessages } from "./html-messages.js";
import {
  $isMarkdownImageNode,
  $removeImageNode,
  computeProportionalSize,
  currentImageWidth,
  editorContentWidth,
  imageAspectRatio,
  ImageEditorContext,
  MIN_IMAGE_WIDTH,
  type MarkdownImageNode,
  type RichTextImageAlign,
} from "./image-node.js";
import { isSafeRichTextUrl } from "./urls.js";

const HANDLE_STEP = 16;

interface DragSession {
  pointerId: number;
  startX: number;
  startW: number;
  ratio: number | null;
  maxW: number | null;
  sign: number;
  next: { width: number; height: number | undefined } | null;
}

export interface ImageEditorProps {
  nodeKey: NodeKey;
  alt: string;
  width?: number;
  height?: number;
  align: RichTextImageAlign;
  isHtml: boolean;
  hasPreview: boolean;
  naturalSize: { width: number; height: number } | null;
  frameRef: RefObject<HTMLSpanElement | null>;
  imgRef: RefObject<HTMLImageElement | null>;
  altInputRef: RefObject<HTMLInputElement | null>;
  clearSelection: () => void;
}

/**
 * Lazy-loaded editing controls for a selected image: drag resize handles in HTML mode and a
 * contextual popover for alt text, decorative status, alignment, width, replace and remove.
 */
export default function ImageEditor({
  nodeKey,
  alt,
  width,
  height,
  align,
  isHtml,
  hasPreview,
  naturalSize,
  frameRef,
  imgRef,
  altInputRef,
  clearSelection,
}: ImageEditorProps) {
  const [editor] = useLexicalComposerContext();
  const editorContext = useContext(ImageEditorContext);
  const messages = useMessages(richTextHtmlMessages);

  const [altDraft, setAltDraft] = useState(alt);
  const lastCommittedAlt = useRef(alt);
  const rememberedAlt = useRef(alt);
  const [unmarkedDecorative, setUnmarkedDecorative] = useState(false);

  const [widthDraft, setWidthDraft] = useState(width ? String(width) : "");
  const lastCommittedWidth = useRef(width);

  const dragRef = useRef<DragSession | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  const replaceUpload = useActionFeedback();
  const [replaceError, setReplaceError] = useState<string>();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (alt !== lastCommittedAlt.current) {
      lastCommittedAlt.current = alt;
      setAltDraft(alt);
      if (alt) {
        rememberedAlt.current = alt;
        setUnmarkedDecorative(false);
      }
    }
  }, [alt]);

  useEffect(() => {
    if (width !== lastCommittedWidth.current) {
      lastCommittedWidth.current = width;
      setWidthDraft(width ? String(width) : "");
    }
  }, [width]);

  const updateNode = (mutate: (node: MarkdownImageNode) => void) => {
    if (!editor.isEditable()) return;
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if ($isMarkdownImageNode(node)) mutate(node);
    });
  };

  const decorative = altDraft === "" && !unmarkedDecorative;

  const handleAltChange = (next: string) => {
    setAltDraft(next);
    lastCommittedAlt.current = next;
    if (next) {
      rememberedAlt.current = next;
      setUnmarkedDecorative(false);
    } else {
      // Typing to clear leaves decorative unticked until the person explicitly marks decorative.
      setUnmarkedDecorative(true);
    }
    updateNode((node) => node.setAlt(next));
  };

  const handleDecorativeChange = (checked: boolean) => {
    if (checked) {
      if (altDraft) rememberedAlt.current = altDraft;
      setUnmarkedDecorative(false);
      setAltDraft("");
      lastCommittedAlt.current = "";
      updateNode((node) => node.setAlt(""));
    } else {
      setUnmarkedDecorative(true);
      const restored = rememberedAlt.current;
      if (restored) {
        setAltDraft(restored);
        lastCommittedAlt.current = restored;
        updateNode((node) => node.setAlt(restored));
      } else {
        altInputRef.current?.focus();
      }
    }
  };

  const applyWidth = (desired: number) => {
    const ratio = imageAspectRatio(naturalSize, width, height, imgRef.current);
    const maxW = editorContentWidth(frameRef.current);
    const next = computeProportionalSize(desired, ratio, maxW);
    lastCommittedWidth.current = next.width;
    setWidthDraft(String(next.width));
    updateNode((node) => node.setDimensions(next.width, next.height));
  };

  const commitWidthDraft = () => {
    const trimmed = widthDraft.trim();
    if (!trimmed) {
      if (width !== undefined || height !== undefined) {
        lastCommittedWidth.current = undefined;
        updateNode((node) => node.setDimensions(undefined, undefined));
      }
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setWidthDraft(width ? String(width) : "");
      return;
    }
    applyWidth(parsed);
  };

  const handleResetSize = () => {
    lastCommittedWidth.current = undefined;
    setWidthDraft("");
    updateNode((node) => node.setDimensions(undefined, undefined));
  };

  const handleAlignChange = (next: RichTextImageAlign) => {
    updateNode((node) => node.setAlign(next));
  };

  const handleRemove = () => {
    if (!editor.isEditable()) return;
    editor.update(() => {
      $removeImageNode(nodeKey);
    });
    editor.focus();
  };

  const uploadAttachment = editorContext?.uploadAttachment;
  const isImageUrl = editorContext?.isImageUrl ?? ((url: string) => isSafeRichTextUrl(url, true));

  const handleReplace = async (file: File) => {
    if (!uploadAttachment) return;
    setReplaceError(undefined);
    await replaceUpload.run(
      async () => {
        const attachment = await uploadAttachment(file);
        if (attachment.kind !== "image" || !isImageUrl(attachment.url)) {
          throw new Error(messages.replaceImageInvalid);
        }
        if (!mounted.current || !editor.isEditable()) return;
        const nextAlt = attachment.label || altDraft;
        lastCommittedAlt.current = nextAlt;
        rememberedAlt.current = nextAlt;
        lastCommittedWidth.current = undefined;
        setAltDraft(nextAlt);
        setWidthDraft("");
        setUnmarkedDecorative(false);
        updateNode((node) => node.replaceSource(attachment.url, nextAlt, attachment.id));
      },
      (error) => {
        if (!mounted.current) return;
        const message = error instanceof Error ? error.message : messages.imageNotReplaced;
        setReplaceError(message);
        if (editorContext?.onAttachmentError) editorContext.onAttachmentError(error);
        else toast.danger(messages.imageNotReplaced, { description: message });
      },
    );
  };

  const startDrag = (edge: "start" | "end") => (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const img = imgRef.current;
    if (!img) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    const rtl = isRtl(handle);
    const startX = event.clientX;
    const startW = currentImageWidth(width, naturalSize, img);
    const ratio = imageAspectRatio(naturalSize, width, height, img);
    const maxW = editorContentWidth(frameRef.current);
    // Inline-end grows rightward in LTR and leftward in RTL; inline-start is opposite.
    const sign = (edge === "end" ? 1 : -1) * (rtl ? -1 : 1);
    dragRef.current = { pointerId: event.pointerId, startX, startW, ratio, maxW, sign, next: null };
    frameRef.current?.setAttribute("data-resizing", "");
  };

  const moveDrag = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current;
    const img = imgRef.current;
    if (!drag || !img || drag.pointerId !== event.pointerId) return;
    const delta = (event.clientX - drag.startX) * drag.sign;
    const next = computeProportionalSize(drag.startW + delta, drag.ratio, drag.maxW);
    drag.next = next;
    // R18.5: write styles directly to the moving element per pointer frame and commit once on release.
    img.style.width = `${next.width}px`;
    if (next.height) img.style.height = `${next.height}px`;
  };

  const finishDrag = (commit: boolean) => (event: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    frameRef.current?.removeAttribute("data-resizing");
    const img = imgRef.current;
    if (img) {
      img.style.width = "";
      img.style.height = "";
    }
    if (commit && drag.next) {
      const { width: nextWidth, height: nextHeight } = drag.next;
      lastCommittedWidth.current = nextWidth;
      setWidthDraft(String(nextWidth));
      updateNode((node) => node.setDimensions(nextWidth, nextHeight));
    }
  };

  const handleKeyResize = (event: ReactKeyboardEvent<HTMLSpanElement>) => {
    const key = readingKey(event.key, event.currentTarget);
    const current = currentImageWidth(width, naturalSize, imgRef.current);
    const maxW = editorContentWidth(frameRef.current);
    if (key === "ArrowRight" || key === "ArrowUp") {
      event.preventDefault();
      applyWidth(current + (event.shiftKey ? HANDLE_STEP * 3 : HANDLE_STEP));
    } else if (key === "ArrowLeft" || key === "ArrowDown") {
      event.preventDefault();
      applyWidth(current - (event.shiftKey ? HANDLE_STEP * 3 : HANDLE_STEP));
    } else if (key === "Home") {
      event.preventDefault();
      applyWidth(MIN_IMAGE_WIDTH);
    } else if (key === "End" && maxW) {
      event.preventDefault();
      applyWidth(maxW);
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      editor.dispatchCommand(event.shiftKey ? REDO_COMMAND : UNDO_COMMAND, undefined);
    }
  };

  const alignOptions = useMemo<Array<SegmentedOption<RichTextImageAlign>>>(
    () => [
      { value: "inline", label: messages.alignInline, icon: <IconWrapText /> },
      { value: "start", label: messages.alignStart, icon: <IconAlignStart /> },
      { value: "center", label: messages.alignCenter, icon: <IconAlignCenter /> },
      { value: "end", label: messages.alignEnd, icon: <IconAlignEnd /> },
    ],
    [messages],
  );

  const liveWidth = currentImageWidth(width, naturalSize, imgRef.current);
  const maxW = editorContentWidth(frameRef.current);

  const handlePopoverKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      const target = event.target as HTMLElement | null;
      const isTextField =
        target instanceof HTMLInputElement &&
        target.type !== "checkbox" &&
        target.type !== "button";
      if (!isTextField) {
        event.preventDefault();
        editor.dispatchCommand(event.shiftKey ? REDO_COMMAND : UNDO_COMMAND, undefined);
      }
    }
  };

  return (
    <>
      {isHtml && hasPreview ? (
        <>
          {(["start", "end"] as const).map((edge) => (
            <span
              key={edge}
              className="fa-rich-text-image-handle"
              data-edge={edge}
              role="slider"
              tabIndex={0}
              aria-label={messages.resizeImage}
              aria-valuemin={MIN_IMAGE_WIDTH}
              aria-valuemax={maxW ?? undefined}
              aria-valuenow={liveWidth}
              onPointerDown={startDrag(edge)}
              onPointerMove={moveDrag}
              onPointerUp={finishDrag(true)}
              onPointerCancel={finishDrag(false)}
              onKeyDown={handleKeyResize}
            />
          ))}
        </>
      ) : null}
      <Popover.Root
        open
        modal={false}
        onOpenChange={(open, details) => {
          if (open) return;
          if (details.reason === "outside-press") {
            const target = details.event?.target;
            if (target instanceof Node && frameRef.current?.contains(target)) {
              details.cancel();
              return;
            }
            // Clicking inside the file picker or another control in the editor lets Lexical update selection.
            clearSelection();
            return;
          }
          if (details.reason === "escape-key") {
            clearSelection();
            editor.focus();
            return;
          }
          if (details.reason === "focus-out") {
            details.cancel();
          }
        }}
      >
        <Popover.Popup
          anchor={frameRef}
          side="bottom"
          align="start"
          size="sm"
          initialFocus={false}
          finalFocus={false}
          aria-label={messages.imageOptions}
          className="fa-rich-text-image-popover"
        >
          <div className="fa-rich-text-image-controls" onKeyDown={handlePopoverKeyDown}>
            <Field label={messages.altText}>
              <Input
                ref={altInputRef}
                size="sm"
                value={altDraft}
                placeholder={messages.describeImage}
                autoComplete="off"
                onValueChange={handleAltChange}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    editor.focus();
                  }
                }}
              />
            </Field>
            <Checkbox
              size="sm"
              label={messages.decorativeImage}
              checked={decorative}
              onCheckedChange={(checked) => handleDecorativeChange(checked)}
            />
            {isHtml ? (
              <>
                <Field label={messages.imageAlignment} nativeLabel={false}>
                  <Segmented
                    size="sm"
                    iconOnly
                    collapse="none"
                    options={alignOptions}
                    value={align}
                    onValueChange={handleAlignChange}
                  />
                </Field>
                <div className="fa-rich-text-image-size-row">
                  <Field label={messages.imageWidth}>
                    <Input
                      size="sm"
                      type="number"
                      inputMode="numeric"
                      min={MIN_IMAGE_WIDTH}
                      max={maxW ?? undefined}
                      unit={messages.pixels}
                      value={widthDraft}
                      placeholder={naturalSize ? String(naturalSize.width) : undefined}
                      onValueChange={setWidthDraft}
                      onBlur={commitWidthDraft}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          commitWidthDraft();
                        } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                          event.preventDefault();
                          const step = (event.shiftKey ? HANDLE_STEP * 3 : HANDLE_STEP) * (event.key === "ArrowUp" ? 1 : -1);
                          applyWidth(liveWidth + step);
                        }
                      }}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={width === undefined && height === undefined}
                    onClick={handleResetSize}
                  >
                    {messages.originalSize}
                  </Button>
                </div>
              </>
            ) : null}
            <div className="fa-rich-text-image-actions">
              {uploadAttachment ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<IconReplace />}
                    aria-label={messages.replaceImage}
                    status={replaceUpload.status}
                    statusAnnouncement={false}
                    tooltip={replaceUpload.status === "error" && replaceError ? replaceError : undefined}
                    disabled={replaceUpload.status === "pending"}
                    onClick={() => fileRef.current?.click()}
                  >
                    {messages.replaceImage}
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    className="fa-rich-text-file"
                    aria-label={messages.replaceImageFile}
                    tabIndex={-1}
                    accept={editorContext?.attachmentAccept ?? "image/*"}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file) void handleReplace(file);
                    }}
                  />
                </>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<IconTrash />}
                onClick={handleRemove}
              >
                {messages.removeImage}
              </Button>
            </div>
          </div>
        </Popover.Popup>
      </Popover.Root>
    </>
  );
}
