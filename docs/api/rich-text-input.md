# RichTextInput

A Markdown or HTML document with an editable visual view and optional source view. The toolbar
uses Glass UX Button, Segmented, Menu and Popover controls. Supports paragraphs,
headings, quotes, fenced code, bold, italic, inline code, strike-through, lists,
task lists, links and inline images. Choose Quote from Block style for Markdown blockquotes.
Plain link clicks place the editing caret; Ctrl/⌘-click, middle-click or the link popover's
Open link action opens a safe destination separately. Read-only links open on a normal click.
HTTP(S), mailto:, tel: and relative destinations are syntax checked; applications own
allowed-domain and other business policies. Unsupported syntax remains available in source.
The editing engine loads only when this component renders.

`import { RichTextInput } from "glass-ux/rich-text"`

[Live examples](https://dastari.github.io/glass-ux/components/rich-text-input)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-describedby | `string \| undefined` | See type | no | — | IDs of supporting or validation text. |
| aria-label | `string \| undefined` | See type | no | — | Accessible name for a bare input. |
| aria-labelledby | `string \| undefined` | See type | no | — | IDs providing the accessible name. |
| attachmentAccept | `string \| undefined` | See type | no | — | File picker accept attribute used by the upload adapter. Default unrestricted. |
| className | `string \| undefined` | See type | no | — | Outer layout classes. |
| defaultValue | `string \| undefined` | See type | no | "" | Initial document when the host does not control value. Default empty. |
| defaultView | `RichTextView \| undefined` | "html", "markdown", "visual" | no | — | Initial presentation for an uncontrolled view. Default visual. |
| disabled | `boolean \| undefined` | false, true | no | — | Disable editing, link activation, toolbar controls and source switching. |
| editorRef | `Ref<RichTextHandle> \| undefined` | See type | no | — | The host's handle: focus at the start or end, and insert HTML below the caret. |
| format | `RichTextFormat \| undefined` | "html", "markdown" | no | "markdown" | `markdown` (default) or `html`. With `html`, the value, form submission and source view are HTML fragments, never converted through Markdown: for mail and other HTML documents. |
| id | `string \| undefined` | See type | no | — | ID of the active editing surface. Field supplies a label when wrapped. |
| inlineImage | `((file: File, source: RichTextImageSource) => boolean) \| undefined` | See type | no | — | Decides whether a file from the toolbar picker, clipboard paste or drag-and-drop is uploaded as an inline image placeholder. Default: files with an `image/` MIME type. Declined paste and drop events propagate to outer drop zones. |
| invalid | `boolean \| undefined` | false, true | no | — | Mark a bare input invalid; RichTextField derives this from validation. |
| maxHeight | `number \| undefined` | See type | no | 480 | Maximum content height, in CSS pixels; longer documents scroll. Default 480. |
| mentions | `RichTextMentions \| undefined` | See type | no | — | Offer an @ mention list in the visual view. Off by default. |
| minHeight | `number \| undefined` | See type | no | 160 | Minimum content height, in CSS pixels. Default 160. Toolbar height is additional. |
| name | `string \| undefined` | See type | no | — | Native form field name; its value is the document in `format`. |
| onAssetsChange | `((assets: RichTextAsset[]) => void) \| undefined` | See type | no | — | Called whenever the set of images referenced by the document changes (including after undo, redo and external value updates), deduplicated by `src`. Imported images carry no `id`. |
| onAttachmentError | `((error: unknown) => void) \| undefined` | See type | no | — | Reports an upload failure to the host instead of the default toast. The Attach button shows the failure in place, its tooltip carries the message and a status region announces it. |
| onBlur | `((event: FocusEvent<HTMLDivElement>) => void) \| undefined` | See type | no | — | Called when focus leaves the complete editor, including its toolbar. |
| onDeclinedFiles | `((files: File[], source: "paste" \| "drop") => void) \| undefined` | See type | no | — | Receives the declined files in original order when the editor handles part of a paste or drop inline. If all files are declined the event bubbles instead. |
| onDiscard | `((report: RichTextDiscardReport) => void) \| undefined` | See type | no | — | HTML format: called when importing HTML (`value`, a paste or `insertHtml`) drops unsafe elements, attributes or styles in the editor's safety floor, or drops unsupported elements or inline styles outside kept blocks. Not called when nothing was dropped. |
| onError | `((error: Error) => void) \| undefined` | See type | no | — | Receives an editing-engine error; the original Markdown remains available in source view. |
| onUploadsChange | `((state: RichTextUploadsState) => void) \| undefined` | See type | no | — | Called whenever the counts of pending or failed inline image uploads change, so the host can block submission while uploads are incomplete. |
| onValueChange | `((value: string) => void) \| undefined` | See type | no | — | The next document after an edit, in `format`. View changes do not rewrite the document. |
| onViewChange | `((view: RichTextView) => void) \| undefined` | See type | no | — | Called when a person chooses Visual or the source view. |
| placeholder | `string \| undefined` | See type | no | — | Prompt shown in an empty document. Default "Write a document…". |
| preserve | `string \| undefined` | See type | no | — | HTML format: a selector for elements kept whole, exported exactly as they came in, rather than converted into editable text. Default: quoted messages (`blockquote[type="cite"]`, `.gmail_quote`), tables and `[data-preserve]`. Each shows in an isolated preview that loads nothing but resolved images, with Edit as text (losing what the editor cannot represent) and Remove. Pass "" to convert everything. |
| readOnly | `boolean \| undefined` | false, true | no | — | Prevent edits while allowing selection, source inspection and normal safe-link opening in a new tab. |
| ref | `Ref<HTMLDivElement \| HTMLTextAreaElement> \| undefined` | See type | no | — | Receives the visible editing surface for focus. |
| remoteImages | `boolean \| undefined` | false, true | no | — | HTML format: load remote (http) images in the document and in kept blocks. Default false. |
| required | `boolean \| undefined` | false, true | no | — | Announce that the document is required. Validate with richTextSchema. |
| resize | `boolean \| undefined` | false, true | no | — | Allow vertical resizing of the editing surface between its limits. Default true. |
| resolveImage | `((src: string) => string \| undefined) \| undefined` | See type | no | — | HTML format: the address to show an image from, for `cid:` and other references the host owns (a `blob:` URL of an attachment). Only the preview uses it; the document keeps the original `src`. Return undefined for a placeholder. Keep the function stable. |
| sanitizeHtml | `((html: string, source: RichTextHtmlSource) => string) \| undefined` | See type | no | — | HTML format: the host's sanitizer, run on every HTML that enters the editor (the value, a paste, `insertHtml`) before it is parsed. It sets the policy: allowed tags, attributes, CSS and URLs. After it the editor always removes scripts, frames, forms, event handlers and executable URLs. Source-view text reaches `onValueChange` as typed and is sanitized when the document takes it in. |
| slashCommands | `boolean \| readonly RichTextCommand[] \| undefined` | See type | no | — | Offer a / menu at the start of a block in the visual view: `true` for the block styles and lists, or your own rows. Off by default. |
| sourceView | `boolean \| undefined` | false, true | no | — | Offer the source view (Markdown or HTML). Labels become named Eye/Code icons before formatting wraps. Default true. |
| spellCheck | `boolean \| undefined` | false, true | no | — | Enable browser spelling checks. Default true. |
| style | `CSSProperties \| undefined` | See type | no | — | Outer layout styles. |
| uploadAttachment | `((file: File) => Promise<RichTextAttachment>) \| undefined` | See type | no | — | Host-owned upload adapter. When supplied, the toolbar offers Attach file. |
| value | `string \| undefined` | See type | no | — | Controlled document, in `format`. Editor JSON is never emitted. |
| view | `RichTextView \| undefined` | "html", "markdown", "visual" | no | — | Controlled presentation. Default visual; the visual view is directly editable. |
