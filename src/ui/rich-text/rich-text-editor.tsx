import { useMessages } from "../../lib/i18n/index.js"
import { richTextMessages } from "./messages.js"
import { Field as BaseField } from "@base-ui/react/field";
import { CodeNode } from "@lexical/code";
import { $isListNode, ListItemNode, ListNode } from "@lexical/list";
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from "@lexical/markdown";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  ContentEditable,
  type ContentEditableProps,
} from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import {
  $getNodeByKey,
  $getRoot,
  $setSelection,
  CLEAR_HISTORY_COMMAND,
  SKIP_DOM_SELECTION_TAG,
  type HTMLConfig,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  type LexicalNodeReplacement,
} from "lexical";
import {
  useEffect,
  useCallback,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "../../lib/cx.js";
import { Segmented } from "../segmented/index.js";
import { Textarea } from "../textarea/index.js";
import { EditorToolbar } from "./editor-toolbar.js";
import { ImageEditorContext, MarkdownImageNode, type RichTextImageEditorContext } from "./image-node.js";
import { MARKDOWN_LINK_NODES } from "./link-node.js";
import { LinkActivation } from "./link-activation.js";
import { MARKDOWN_TRANSFORMERS } from "./markdown.js";
import type { RichTextHandle, RichTextInputProps, RichTextView } from "./rich-text.js";
import { isSafeRichTextUrl } from "./urls.js";
import { TypeaheadPlugin } from "./typeahead-plugin.js";
import { richTextViews } from "./view-options.js";

const EXTERNAL_TAG = "glass-rich-text-source";

/** How a document is stored: the nodes it needs and its conversion to and from the value. */
export interface EditorFormat {
  /** The source view's name and the value's language. */
  kind: "markdown" | "html";
  /** Nodes beyond the shared set. */
  nodes?: readonly (Klass<LexicalNode> | LexicalNodeReplacement)[];
  /** DOM conversions for pasted and imported HTML. */
  html?: HTMLConfig;
  /** Replace the document with `value`, inside an update. */
  $import: (editor: LexicalEditor, value: string) => void;
  /** The document as a value, inside a read. */
  $export: (editor?: LexicalEditor) => string;
  /** Which uploaded image addresses the document may hold. */
  isImageUrl?: (url: string) => boolean;
  /** Insert a fragment after the caret's block, inside an update. HTML only. */
  $insertHtml?: (editor: LexicalEditor, html: string, options: { preserve?: boolean }) => void;
}

const MARKDOWN_FORMAT: EditorFormat = {
  kind: "markdown",
  $import: (_editor, value) =>
    $convertFromMarkdownString(value, MARKDOWN_TRANSFORMERS, undefined, false),
  $export: () => $convertToMarkdownString(MARKDOWN_TRANSFORMERS, undefined, false),
};

/** The host's handle: focus at an end, and insert HTML below the caret. */
function HandlePlugin({ handle, format }: { handle?: Ref<RichTextHandle>; format: EditorFormat }) {
  const [editor] = useLexicalComposerContext();
  useImperativeHandle(
    handle,
    () => ({
      focus(at) {
        if (at)
          editor.update(() => {
            if (at === "end") $getRoot().selectEnd();
            else $getRoot().selectStart();
          });
        editor.focus();
      },
      insertHtml(html, options = {}) {
        if (!format.$insertHtml) {
          if (import.meta.env.DEV) console.error('RichTextInput: insertHtml needs format="html".');
          return;
        }
        editor.update(() => format.$insertHtml!(editor, html, options));
      },
    }),
    [editor, format],
  );
  return null;
}
const THEME = {
  paragraph: "fa-rich-text-paragraph",
  quote: "fa-rich-text-quote",
  code: "fa-rich-text-code-block",
  list: {
    nested: { listitem: "fa-rich-text-list-nested" },
    listitemChecked: "fa-rich-text-check",
    listitemUnchecked: "fa-rich-text-check",
  },
  text: {
    bold: "fa-rich-text-bold",
    italic: "fa-rich-text-italic",
    code: "fa-rich-text-code",
    strikethrough: "fa-rich-text-strike",
  },
};

/**
 * Lexical gives a task list's rows `role="checkbox"`, and a list may only hold list items
 * (axe `list`, serious), so a task list is a group of checkboxes.
 */
function TaskListSemantics() {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      editor.registerMutationListener(
        ListNode,
        (mutations) => {
          editor.getEditorState().read(() => {
            for (const [key, mutation] of mutations) {
              if (mutation === "destroyed") continue;
              const node = $getNodeByKey(key);
              const element = editor.getElementByKey(key);
              if (!$isListNode(node) || !element) continue;
              if (node.getListType() === "check") element.setAttribute("role", "group");
              else element.removeAttribute("role");
            }
          });
        },
        { skipInitialization: false },
      ),
    [editor],
  );
  return null;
}

/** Keep the value's ownership outside Lexical. Imports never trigger a value-change callback. */
function DocumentState({
  format,
  value,
  onValueChange,
  editable,
}: {
  format: EditorFormat;
  value: string;
  /** Called with the document as a value after each edit that changes it; not for updates applied from `value`. */
  onValueChange?: (value: string) => void;
  editable: boolean;
}) {
  const [editor] = useLexicalComposerContext();
  const lastSource = useRef(value);
  const canonical = useRef<string | null>(null);
  // Edits sent to the host and not yet seen again. A host may apply them late, and an old
  // one coming back is not a change: importing it would drop what was typed since.
  const unechoed = useRef<string[]>([]);
  const callback = useRef(onValueChange);
  useEffect(() => {
    callback.current = onValueChange;
  }, [onValueChange]);
  useEffect(() => {
    canonical.current = editor.getEditorState().read(() => format.$export(editor));
    return editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        if (!dirtyElements.size && !dirtyLeaves.size) return;
        const next = editorState.read(() => format.$export(editor));
        if (tags.has(EXTERNAL_TAG)) {
          canonical.current = next;
          return;
        }
        if (canonical.current === next) return;
        canonical.current = next;
        lastSource.current = next;
        unechoed.current.push(next);
        callback.current?.(next);
      },
    );
  }, [editor, format]);
  useEffect(() => {
    editor.setEditable(editable);
    const echoed = unechoed.current.indexOf(value);
    if (echoed >= 0) {
      unechoed.current.splice(0, echoed + 1);
      return;
    }
    if (value === lastSource.current) return;
    lastSource.current = value;
    unechoed.current = [];
    editor.update(
      () => {
        format.$import(editor, value);
        $setSelection(null);
      },
      { tag: [EXTERNAL_TAG, SKIP_DOM_SELECTION_TAG], discrete: true },
    );
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
  }, [editor, format, value, editable]);
  return null;
}

function assignRef<T>(ref: Ref<T> | undefined, element: T | null) {
  if (typeof ref === "function") ref(element);
  else if (ref) ref.current = element;
}

/** Keep the editor root connected when Field focus/validation or controlled values rerender. */
function VisualSurface({
  control,
  ref,
  ...props
}: Omit<ContentEditableProps, "ref" | "placeholder" | "aria-placeholder"> & {
  control: InputHTMLAttributes<HTMLInputElement> & {
    ref?: Ref<HTMLDivElement>;
  };
  ref?: Ref<HTMLDivElement | HTMLTextAreaElement>;
}) {
  const {
    value: _value,
    defaultValue: _default,
    name: _name,
    type: _type,
    onChange: _onChange,
    disabled: _disabled,
    required: _required,
    readOnly: _readonly,
    ref: fieldRef,
    ...attributes
  } = control;
  const connect = useCallback(
    (element: HTMLDivElement | null) => {
      assignRef(fieldRef, element);
      assignRef(ref, element);
    },
    [fieldRef, ref],
  );
  return (
    <ContentEditable
      {...(attributes as Omit<
        ContentEditableProps,
        "placeholder" | "aria-placeholder"
      >)}
      {...props}
      placeholder={null}
      ref={connect}
    />
  );
}

function EditorContent({
  value = "",
  view,
  ref,
  disabled,
  readOnly,
  required,
  invalid,
  name,
  id,
  placeholder,
  spellCheck,
  onValueChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: Pick<
  RichTextInputProps,
  | "value"
  | "ref"
  | "disabled"
  | "readOnly"
  | "required"
  | "invalid"
  | "name"
  | "id"
  | "placeholder"
  | "spellCheck"
  | "onValueChange"
  | "aria-label"
  | "aria-labelledby"
  | "aria-describedby"
> & { view: RichTextView }) {
  const aria = {
    ...(ariaLabel !== undefined ? { "aria-label": ariaLabel } : {}),
    ...(ariaLabelledBy !== undefined
      ? { "aria-labelledby": ariaLabelledBy }
      : {}),
    ...(ariaDescribedBy !== undefined
      ? { "aria-describedby": ariaDescribedBy }
      : {}),
  };
  return (
    <div className="fa-rich-text-content">
      <RichTextPlugin
        contentEditable={
          view === "visual" ? (
            <BaseField.Control
              id={id}
              name={name}
              value={value}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              aria-invalid={invalid || undefined}
              render={(props) => {
                return (
                  <VisualSurface
                    control={
                      props as InputHTMLAttributes<HTMLInputElement> & {
                        ref?: Ref<HTMLDivElement>;
                      }
                    }
                    {...aria}
                    ref={ref}
                    role="textbox"
                    aria-multiline="true"
                    aria-readonly={readOnly || undefined}
                    aria-required={required || undefined}
                    aria-disabled={disabled || undefined}
                    aria-invalid={invalid || props["aria-invalid"]}
                    spellCheck={spellCheck}
                    tabIndex={disabled ? -1 : 0}
                    className="fa-rich-text-editable"
                  />
                );
              }}
            />
          ) : (
            <ContentEditable hidden tabIndex={-1} aria-hidden="true" />
          )
        }
        placeholder={
          view === "visual" && placeholder ? (
            <span className="fa-rich-text-placeholder">{placeholder}</span>
          ) : null
        }
        ErrorBoundary={LexicalErrorBoundary}
      />
      {view !== "visual" ? (
        <Textarea
          {...aria}
          id={id}
          name={name}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          invalid={invalid}
          spellCheck={false}
          placeholder={placeholder}
          resize={false}
          className="fa-rich-text-source"
          ref={(element) => assignRef(ref, element)}
          minRows={1}
          maxRows={1000}
        />
      ) : null}
      {view === "visual" && name ? (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      ) : null}
    </div>
  );
}

/** Lazy internal engine for the Markdown format. The public entry imports no Lexical runtime until used. */
export default function RichTextEditor(props: RichTextInputProps) {
  return <RichTextEngine {...props} format={MARKDOWN_FORMAT} />;
}

/** The editor shared by both formats; `children` adds a format's plugins inside the composer. */
export function RichTextEngine({
  format,
  children,
  value = "",
  onValueChange,
  view: controlledView,
  defaultView = "visual",
  onViewChange,
  sourceView = true,
  placeholder: placeholderProp,
  minHeight = 160,
  maxHeight = 480,
  resize = true,
  spellCheck = true,
  disabled,
  readOnly,
  className,
  style,
  ref,
  onBlur,
  onError,
  mentions,
  slashCommands,
  editorRef,
  sanitizeHtml: _sanitize,
  preserve: _preserve,
  resolveImage: _resolve,
  remoteImages: _remote,
  ...props
}: Omit<RichTextInputProps, "format"> & {
  format: EditorFormat;
  children?: ReactNode;
}) {
  const messages = useMessages(richTextMessages)
  const placeholder = placeholderProp ?? messages.writeADocument

  const [innerView, setView] = useState<RichTextView>(defaultView);
  const chosen = sourceView ? (controlledView ?? innerView) : "visual";
  // Either source name opens the source view of whichever format the document uses.
  const view: RichTextView = chosen === "visual" ? "visual" : format.kind;
  const namespace = useId();
  const [config] = useState(() => ({
    namespace,
    editable: !disabled && !readOnly,
    nodes: [
      HeadingNode,
      QuoteNode,
      CodeNode,
      ListNode,
      ListItemNode,
      ...MARKDOWN_LINK_NODES,
      MarkdownImageNode,
      ...(format.nodes ?? []),
    ],
    html: format.html,
    theme: THEME,
    editorState: (editor: LexicalEditor) => {
      format.$import(editor, value);
      $setSelection(null);
    },
    onError: (error: Error) => {
      onError?.(error);
      if (!onError) console.error("RichTextInput:", error);
    },
  }));
  const imageEditor = useMemo<RichTextImageEditorContext>(
    () => ({
      format: format.kind,
      uploadAttachment: props.uploadAttachment,
      attachmentAccept: props.attachmentAccept,
      onAttachmentError: props.onAttachmentError,
      isImageUrl: format.isImageUrl ?? ((url) => isSafeRichTextUrl(url, true)),
    }),
    [format, props.attachmentAccept, props.onAttachmentError, props.uploadAttachment],
  );
  return (
    <div
      className={cx("fa-control fa-rich-text", className)}
      data-view={view}
      data-readonly={readOnly ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={props.invalid ? "" : undefined}
      data-resize={resize ? "" : undefined}
      style={
        {
          ...style,
          "--_rich-min": `${minHeight}px`,
          "--_rich-max": `${maxHeight}px`,
        } as CSSProperties
      }
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          onBlur?.(event);
      }}
    >
      <ImageEditorContext.Provider value={imageEditor}>
        <LexicalComposer initialConfig={config}>
        <div className="fa-rich-text-toolbar">
          <EditorToolbar
            disabled={disabled || readOnly || view !== "visual"}
            uploadAttachment={props.uploadAttachment}
            attachmentAccept={props.attachmentAccept}
            onAttachmentError={props.onAttachmentError}
            isImageUrl={format.isImageUrl}
          />
          {sourceView ? (
            <div className="fa-rich-text-modes-slot">
              <Segmented
                className="fa-rich-text-modes"
                size="sm"
                options={richTextViews(messages, format.kind)}
                value={view}
                disabled={disabled}
                aria-label={messages.documentView}
                onValueChange={(next) => {
                  if (controlledView === undefined) setView(next);
                  onViewChange?.(next);
                }}
              />
            </div>
          ) : null}
        </div>
        <DocumentState
          format={format}
          value={value}
          onValueChange={onValueChange}
          editable={!disabled && !readOnly && view === "visual"}
        />
        <EditorContent
          {...props}
          value={value}
          onValueChange={onValueChange}
          view={view}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          spellCheck={spellCheck}
          ref={ref}
        />
        <HistoryPlugin />
        <ListPlugin shouldPreserveNumbering />
        <CheckListPlugin />
        <TaskListSemantics />
        <LinkPlugin
          validateUrl={isSafeRichTextUrl}
          attributes={{ rel: "noopener noreferrer" }}
        />
        <LinkActivation readOnly={readOnly} disabled={disabled} />
        <MarkdownShortcutPlugin transformers={MARKDOWN_TRANSFORMERS} />
        {(mentions || slashCommands) && view === "visual" && !disabled && !readOnly ? (
          <TypeaheadPlugin mentions={mentions} slashCommands={slashCommands} />
        ) : null}
        <HandlePlugin handle={editorRef} format={format} />
        {children}
      </LexicalComposer>
      </ImageEditorContext.Provider>
    </div>
  );
}
