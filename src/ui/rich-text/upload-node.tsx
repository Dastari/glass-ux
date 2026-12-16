import { caretFromPoint } from "@lexical/clipboard";
import { $createLinkNode } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import {
  $createParagraphNode,
  $createRangeSelection,
  $createTextNode,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isRootNode,
  $isTextNode,
  $nodesOfType,
  $setSelection,
  COMMAND_PRIORITY_NORMAL,
  DRAGOVER_COMMAND,
  DROP_COMMAND,
  DecoratorNode,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  PASTE_COMMAND,
  type BaseSelection,
  type DOMExportOutput,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
} from "lexical";
import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  IconRefresh,
  IconTrash,
  IconWarning,
} from "../../icons/generated/icons.js";
import { useMessages } from "../../lib/i18n/index.js";
import { Button } from "../button/index.js";
import { Spinner } from "../spinner/index.js";
import { MarkdownImageNode } from "./image-node.js";
import { richTextMessages } from "./messages.js";
import { richTextUploadMessages } from "./upload-messages.js";
import type {
  RichTextAttachment,
  RichTextImageSource,
  RichTextUploadsState,
} from "./rich-text.js";
import { isSafeRichTextUrl } from "./urls.js";

type SerializedUpload = SerializedLexicalNode & {
  uploadId: string;
  name: string;
};

/** Runtime record for one inline upload; temporary preview object URLs live only here, never in editor state. */
export interface UploadRecord {
  id: string;
  file: File;
  name: string;
  status: "pending" | "failed" | "completed" | "cancelled";
  error?: string;
  previewUrl?: string;
  result?: RichTextAttachment;
  attempt: number;
}

export interface UploadControllerOptions {
  uploadAttachment?: (file: File) => Promise<RichTextAttachment>;
  isImageUrl: (url: string) => boolean;
  inlineImage?: (file: File, source: RichTextImageSource) => boolean;
  onAttachmentError?: (error: unknown) => void;
  onUploadsChange?: (state: RichTextUploadsState) => void;
  onStatusMessage?: (message: string | undefined) => void;
  disabled?: boolean;
  readOnly?: boolean;
  unsafeMessage: string;
  defaultErrorMessage: string;
}

export function normalizeImageDimension(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : undefined;
}

/** Build the final inline image or link node from a validated host attachment. */
export function $createAttachmentNode(
  attachment: RichTextAttachment,
  fallbackName: string,
): LexicalNode {
  if (attachment.kind === "image") {
    return new MarkdownImageNode(
      attachment.url,
      attachment.label,
      undefined,
      undefined,
      normalizeImageDimension(attachment.width),
      normalizeImageDimension(attachment.height),
      undefined,
      attachment.id,
    );
  }
  const link = $createLinkNode(attachment.url);
  link.append($createTextNode(attachment.label || fallbackName));
  return link;
}

/** Extract files from a clipboard or drag DataTransfer without duplicating files listed in both `files` and `items`. */
function extractTransferFiles(data: DataTransfer | null | undefined): File[] {
  if (!data) return [];
  if (data.files && data.files.length > 0) return [...data.files];
  if (data.items) {
    const files: File[] = [];
    for (let i = 0; i < data.items.length; i += 1) {
      const item = data.items[i];
      if (item?.kind === "file") {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    return files;
  }
  return [];
}

function createPreviewUrl(file: File): string | undefined {
  if (!/^image\//i.test(file.type)) return undefined;
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
  try {
    return URL.createObjectURL(file);
  } catch {
    return undefined;
  }
}

function revokePreviewUrl(record: UploadRecord) {
  if (!record.previewUrl) return;
  if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    try {
      URL.revokeObjectURL(record.previewUrl);
    } catch {
      // Ignore already-revoked or synthetic URLs.
    }
  }
  record.previewUrl = undefined;
}

/** Place the selection at the drop point inside the editor root, when resolvable. */
function $selectDropPoint(editor: LexicalEditor, x: number, y: number) {
  const rootElement = editor.getRootElement();
  const point = caretFromPoint(x, y, rootElement);
  if (!point || !rootElement || !rootElement.contains(point.node)) return;
  const nearest = $getNearestNodeFromDOMNode(point.node);
  if (!nearest) return;
  const selection = $createRangeSelection();
  if ($isTextNode(nearest)) {
    const offset = Math.min(point.offset, nearest.getTextContentSize());
    selection.anchor.set(nearest.getKey(), offset, "text");
    selection.focus.set(nearest.getKey(), offset, "text");
    $setSelection(selection);
    return;
  }
  if ($isRootNode(nearest)) {
    const count = nearest.getChildrenSize();
    if (count > 0) {
      const child = nearest.getChildAtIndex(Math.min(point.offset, count - 1));
      if ($isElementNode(child)) {
        if (point.offset >= count) child.selectEnd();
        else child.selectStart();
        return;
      }
    }
    nearest.selectEnd();
    return;
  }
  if ($isElementNode(nearest)) {
    const offset = Math.min(point.offset, nearest.getChildrenSize());
    selection.anchor.set(nearest.getKey(), offset, "element");
    selection.focus.set(nearest.getKey(), offset, "element");
    $setSelection(selection);
    return;
  }
  const parent = nearest.getParent();
  if (parent) {
    const offset = nearest.getIndexWithinParent() + 1;
    selection.anchor.set(parent.getKey(), offset, "element");
    selection.focus.set(parent.getKey(), offset, "element");
    $setSelection(selection);
  }
}

/** Ensure a RangeSelection anchored inside an inline-capable block before inserting an inline node. */
function $ensureInlineSelection() {
  let selection = $getSelection();
  if (!$isRangeSelection(selection)) {
    $getRoot().selectEnd();
    selection = $getSelection();
  }
  if ($isRangeSelection(selection) && $isRootNode(selection.anchor.getNode())) {
    const root = $getRoot();
    const offset = selection.anchor.offset;
    const at = root.getChildAtIndex(offset);
    const before = offset > 0 ? root.getChildAtIndex(offset - 1) : null;
    if ($isElementNode(at)) {
      at.selectStart();
    } else if ($isElementNode(before)) {
      before.selectEnd();
    } else {
      const paragraph = $createParagraphNode();
      if (at) at.insertBefore(paragraph);
      else root.append(paragraph);
      paragraph.selectStart();
    }
    selection = $getSelection();
  }
  return $isRangeSelection(selection) ? selection : null;
}

/**
 * Coordinates inline image uploads for one editor instance: placeholder nodes, object-URL
 * previews, retry/cancel, undo/redo cleanup and host pending/failed counts.
 */
export class UploadController {
  private editor: LexicalEditor;
  private options: UploadControllerOptions;
  private records = new Map<string, UploadRecord>();
  private snapshots = new Map<string, UploadRecord>();
  private listeners = new Set<() => void>();
  private nextId = 0;
  private disposed = false;
  private lastCounts: RichTextUploadsState = { pending: 0, failed: 0 };

  constructor(editor: LexicalEditor, options: UploadControllerOptions) {
    this.editor = editor;
    this.options = options;
  }

  configure(options: UploadControllerOptions) {
    this.options = options;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot(uploadId: string): UploadRecord | undefined {
    return this.snapshots.get(uploadId);
  }

  getCounts(): RichTextUploadsState {
    let pending = 0;
    let failed = 0;
    for (const record of this.records.values()) {
      if (record.status === "pending") pending += 1;
      else if (record.status === "failed") failed += 1;
    }
    return { pending, failed };
  }

  isInlineImage(file: File, source: RichTextImageSource): boolean {
    if (this.options.inlineImage) return Boolean(this.options.inlineImage(file, source));
    return /^image\//i.test(file.type);
  }

  enqueue(
    files: File[],
    placement?: {
      point?: { x: number; y: number };
      savedSelection?: BaseSelection | null;
      focus?: boolean;
    },
  ) {
    if (
      this.disposed ||
      !this.options.uploadAttachment ||
      this.options.disabled ||
      this.options.readOnly ||
      files.length === 0
    )
      return;

    const batch: UploadRecord[] = [];
    this.editor.update(
      () => {
        if (placement?.point) {
          $selectDropPoint(this.editor, placement.point.x, placement.point.y);
        } else if (placement?.savedSelection) {
          const saved = placement.savedSelection;
          if (
            $isRangeSelection(saved) &&
            $getNodeByKey(saved.anchor.key) &&
            $getNodeByKey(saved.focus.key)
          ) {
            $setSelection(saved.clone());
          } else {
            $getRoot().selectEnd();
          }
        }
        const selection = $ensureInlineSelection();
        if (!selection) return;
        const nodes: UploadNode[] = [];
        for (const file of files) {
          const id = `upload-${++this.nextId}`;
          const record: UploadRecord = {
            id,
            file,
            name: file.name || "image",
            status: "pending",
            previewUrl: createPreviewUrl(file),
            attempt: 0,
          };
          this.records.set(id, record);
          this.snapshots.set(id, { ...record });
          batch.push(record);
          nodes.push(new UploadNode(id, record.name));
        }
        selection.insertNodes(nodes);
      },
      {
        discrete: true,
        onUpdate: () => {
          if (batch.length === 0 || this.disposed) return;
          if (placement?.focus) this.editor.focus();
          this.notify();
          this.emitCounts();
          for (const record of batch) void this.runUpload(record);
        },
      },
    );
  }

  retry(uploadId: string) {
    if (this.disposed || this.options.disabled || this.options.readOnly) return;
    const record = this.records.get(uploadId);
    if (!record || record.status !== "failed") return;
    record.status = "pending";
    record.error = undefined;
    record.previewUrl = createPreviewUrl(record.file);
    this.snapshots.set(uploadId, { ...record });
    this.options.onStatusMessage?.(undefined);
    this.notify();
    this.emitCounts();
    void this.runUpload(record);
  }

  cancel(uploadId: string) {
    if (this.disposed || this.options.disabled || this.options.readOnly) return;
    const record = this.records.get(uploadId);
    if (!record || (record.status !== "pending" && record.status !== "failed")) return;
    revokePreviewUrl(record);
    record.status = "cancelled";
    record.attempt += 1;
    this.snapshots.set(uploadId, { ...record });
    this.editor.update(
      () => {
        for (const node of $nodesOfType(UploadNode)) {
          if (node.__uploadId === uploadId) node.remove();
        }
      },
      { tag: HISTORY_MERGE_TAG, discrete: true },
    );
    this.editor.focus();
    this.notify();
    this.emitCounts();
  }

  /**
   * Reconcile active upload records with the live Lexical state:
   * - Stale placeholders brought back by undo/redo are replaced (if completed) or removed (if cancelled).
   * - Active records whose placeholder left the document (backspace, undo, external value) are cancelled.
   */
  reconcile(editorState: EditorState) {
    if (this.disposed) return;
    const presentIds = new Set<string>();
    const stale: Array<{ key: NodeKey; record: UploadRecord | undefined }> = [];

    editorState.read(() => {
      for (const node of $nodesOfType(UploadNode)) {
        const record = this.records.get(node.__uploadId);
        if (!record || record.status === "completed" || record.status === "cancelled") {
          stale.push({ key: node.getKey(), record });
        } else {
          presentIds.add(node.__uploadId);
        }
      }
    });

    let changed = false;
    for (const record of this.records.values()) {
      if (
        (record.status === "pending" || record.status === "failed") &&
        !presentIds.has(record.id)
      ) {
        revokePreviewUrl(record);
        record.status = "cancelled";
        record.attempt += 1;
        this.snapshots.set(record.id, { ...record });
        changed = true;
      }
    }

    if (stale.length > 0) {
      this.editor.update(
        () => {
          for (const { key, record } of stale) {
            const node = $getNodeByKey(key);
            if (!$isUploadNode(node)) continue;
            if (record?.status === "completed" && record.result) {
              node.replace($createAttachmentNode(record.result, record.name));
            } else {
              node.remove();
            }
          }
        },
        { tag: HISTORY_MERGE_TAG, discrete: true },
      );
    }

    if (changed) {
      this.notify();
      this.emitCounts();
    }
  }

  revive() {
    this.disposed = false;
  }

  dispose() {
    this.disposed = true;
    for (const record of this.records.values()) {
      revokePreviewUrl(record);
      if (record.status === "pending" || record.status === "failed") {
        record.status = "cancelled";
        record.attempt += 1;
      }
    }
    this.listeners.clear();
  }

  private async runUpload(record: UploadRecord) {
    const adapter = this.options.uploadAttachment;
    if (!adapter) return;
    const attempt = ++record.attempt;
    let attachment: RichTextAttachment;
    try {
      attachment = await adapter(record.file);
      if (this.disposed || record.attempt !== attempt || record.status !== "pending") return;
      const valid =
        attachment.kind === "image"
          ? this.options.isImageUrl(attachment.url)
          : isSafeRichTextUrl(attachment.url);
      if (!valid) throw new Error(this.options.unsafeMessage);
    } catch (error) {
      if (this.disposed || record.attempt !== attempt || record.status !== "pending") return;
      revokePreviewUrl(record);
      const message =
        error instanceof Error && error.message
          ? error.message
          : this.options.defaultErrorMessage;
      record.status = "failed";
      record.error = message;
      this.snapshots.set(record.id, { ...record });
      this.notify();
      this.emitCounts();
      this.options.onStatusMessage?.(message);
      this.options.onAttachmentError?.(error);
      return;
    }
    if (this.options.disabled || this.options.readOnly) return;
    revokePreviewUrl(record);
    record.status = "completed";
    record.result = attachment;
    record.error = undefined;
    this.snapshots.set(record.id, { ...record });
    this.editor.update(
      () => {
        for (const node of $nodesOfType(UploadNode)) {
          if (node.__uploadId === record.id) {
            node.replace($createAttachmentNode(attachment, record.name));
            break;
          }
        }
      },
      { tag: HISTORY_MERGE_TAG, discrete: true },
    );
    this.notify();
    this.emitCounts();
  }

  private notify() {
    for (const listener of this.listeners) listener();
  }

  private emitCounts() {
    const next = this.getCounts();
    if (
      next.pending === this.lastCounts.pending &&
      next.failed === this.lastCounts.failed
    )
      return;
    this.lastCounts = next;
    this.options.onUploadsChange?.(next);
  }
}

export const UploadContext = /* @__PURE__ */ createContext<UploadController | null>(null);

const noopSubscribe = () => () => {};

function UploadPlaceholder({ uploadId, name }: { uploadId: string; name: string }) {
  const controller = useContext(UploadContext);
  const editable = useLexicalEditable();
  const messages = { ...useMessages(richTextMessages), ...useMessages(richTextUploadMessages) };
  const record = useSyncExternalStore(
    controller ? controller.subscribe : noopSubscribe,
    () => controller?.getSnapshot(uploadId),
    () => undefined,
  );

  if (!controller || !record || (record.status !== "pending" && record.status !== "failed")) {
    return null;
  }

  if (record.status === "failed") {
    return (
      <span
        className="fa-rich-text-upload-card"
        data-status="failed"
        role="group"
        aria-label={name}
      >
        <span className="fa-rich-text-upload-icon" aria-hidden>
          <IconWarning />
        </span>
        <span className="fa-rich-text-upload-text">
          {messages.uploadFailed(name, record.error ?? messages.attachmentError)}
        </span>
        <span className="fa-rich-text-upload-actions">
          <Button
            type="button"
            variant="soft"
            size="xs"
            icon={<IconRefresh />}
            disabled={!editable}
            aria-description={name}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => controller.retry(uploadId)}
          >
            {messages.retryUpload}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            icon={<IconTrash />}
            disabled={!editable}
            aria-description={name}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => controller.cancel(uploadId)}
          >
            {messages.removeUpload}
          </Button>
        </span>
      </span>
    );
  }

  return (
    <span
      className="fa-rich-text-upload-card"
      data-status="pending"
      role="group"
      aria-label={name}
    >
      {record.previewUrl ? (
        <img
          className="fa-rich-text-upload-thumb"
          src={record.previewUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}
      <Spinner size="sm" label="" />
      <span className="fa-rich-text-upload-text">
        {messages.uploadingFile(name)}
      </span>
      <span className="fa-rich-text-upload-actions">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={!editable}
          aria-description={name}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => controller.cancel(uploadId)}
        >
          {messages.cancelUpload}
        </Button>
      </span>
    </span>
  );
}

/**
 * Transient placeholder node holding an inline image's insertion point while it uploads or
 * waits for retry. Never exported into Markdown or HTML, and never holds a blob URL.
 */
export class UploadNode extends DecoratorNode<ReactNode> {
  __uploadId: string;
  __name: string;

  static override getType() {
    return "glass-rich-text-upload";
  }
  static override clone(node: UploadNode) {
    return new UploadNode(node.__uploadId, node.__name, node.__key);
  }
  static override importJSON(node: SerializedUpload) {
    return new UploadNode(node.uploadId, node.name);
  }
  constructor(uploadId: string, name: string, key?: NodeKey) {
    super(key);
    this.__uploadId = uploadId;
    this.__name = name;
  }
  override createDOM() {
    const element = document.createElement("span");
    element.className = "fa-rich-text-upload";
    element.contentEditable = "false";
    return element;
  }
  override updateDOM() {
    return false;
  }
  override exportDOM(): DOMExportOutput {
    return { element: null };
  }
  override isInline() {
    return true;
  }
  override exportJSON(): SerializedUpload {
    return {
      ...super.exportJSON(),
      type: "glass-rich-text-upload",
      version: 1,
      uploadId: this.__uploadId,
      name: this.__name,
    };
  }
  override getTextContent() {
    return "";
  }
  override decorate() {
    return <UploadPlaceholder uploadId={this.__uploadId} name={this.__name} />;
  }
}

export function $isUploadNode(node: LexicalNode | null | undefined): node is UploadNode {
  return node instanceof UploadNode;
}

/** Handles clipboard paste, drag-and-drop and history reconciliation for inline image uploads. */
export function ImageUploadPlugin({
  controller,
  enabled,
}: {
  controller: UploadController;
  /** True when uploads are allowed (adapter supplied, visual view, not disabled or read-only). */
  enabled: boolean;
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const removeUpdate = editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        if (!dirtyElements.size && !dirtyLeaves.size && !tags.has(HISTORIC_TAG)) return;
        controller.reconcile(editorState);
      },
    );

    if (!enabled) return removeUpdate;

    const removePaste = editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        if (!editor.isEditable()) return false;
        const data = "clipboardData" in event ? event.clipboardData : null;
        if (!data || data.types.includes("application/x-lexical-editor")) return false;
        const files = extractTransferFiles(data);
        if (files.length === 0) return false;
        const accepted = files.filter((file) => controller.isInlineImage(file, "paste"));
        if (accepted.length === 0) {
          // Leave the event un-prevented so an outer handler receives declined files,
          // while preventing Lexical's lower-priority paste handler from consuming it.
          return true;
        }
        event.preventDefault();
        event.stopPropagation();
        controller.enqueue(accepted, { focus: true });
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    );

    const removeDragOver = editor.registerCommand(
      DRAGOVER_COMMAND,
      (event) => {
        if (!editor.isEditable()) return false;
        const types = event.dataTransfer?.types;
        if (!types || ![...types].includes("Files")) return false;
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    );

    const removeDrop = editor.registerCommand(
      DROP_COMMAND,
      (event) => {
        if (!editor.isEditable()) return false;
        const files = extractTransferFiles(event.dataTransfer);
        if (files.length === 0) return false;
        const accepted = files.filter((file) => controller.isInlineImage(file, "drop"));
        if (accepted.length === 0) {
          // Declined files propagate untouched to any outer dropzone (such as FileDrop).
          return true;
        }
        event.preventDefault();
        event.stopPropagation();
        controller.enqueue(accepted, {
          point: { x: event.clientX, y: event.clientY },
          focus: true,
        });
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    );

    return () => {
      removeUpdate();
      removePaste();
      removeDragOver();
      removeDrop();
    };
  }, [editor, controller, enabled]);

  return null;
}
