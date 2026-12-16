# Rich text

`RichTextInput` edits Markdown, or HTML with `format="html"`, visually by default. The optional Markdown view exposes
the source of the same document. `RichTextField` binds the string to TanStack Form with
the shared Field label and reserved validation message. `RichTextSkeleton` reserves the
toolbar and content geometry while a document loads. The editor engine is a lazy import.
[`RichTextReader`](rich-text-reader.md) shows a document with no editor at all.

```tsx
import { RichTextInput, richTextSchema } from "glass-ux/rich-text";
import {
  Form,
  FormActions,
  FormStack,
  formBehaviour,
  useAppForm,
} from "glass-ux/form";
import { z } from "zod";

const schema = z.object({
  document: richTextSchema({ required: true, maxLength: 4000 }),
});

function DocumentForm() {
  const form = useAppForm({
    ...formBehaviour,
    defaultValues: { document: "## Welcome\n\nWrite a **clear handover**." },
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => saveMarkdown(value.document),
  });
  return (
    <Form form={form}>
      <FormStack>
        <form.AppField name="document">
          {(field) => <field.RichTextField label="Document" />}
        </form.AppField>
        <FormActions>
          <form.SubmitButton>Save document</form.SubmitButton>
        </FormActions>
      </FormStack>
    </Form>
  );
}
```

For a bare control, use `value` and `onValueChange`, or supply `defaultValue`. Wrap it in
Field with `nativeLabel={false}`, or give it `aria-label`. `ref` receives the active visual
`HTMLDivElement` or source `HTMLTextAreaElement`; both expose `focus()`. `onBlur` runs when
focus leaves the editor and its toolbar. `readOnly` permits source inspection and selection.
`disabled` disables both editing and the view switch. `invalid` marks a bare control.

The visual subset supports paragraphs, ATX headings 1–6, quotes, fenced code, bold, italic,
strike-through, inline code, ordered/unordered/nested lists, task lists, inline links and
inline images, including image titles. The Block style menu creates headings 1–3, paragraphs,
quotes and code blocks, and announces the selected style. Choose Quote for a paragraph
or type `>` followed by a space; it saves with Markdown’s `>` prefix. Choose Paragraph
to leave the quote. Formatting buttons announce their pressed state. The toolbar uses
Base UI roving focus with Left/Right arrows, and the shared menus/popovers support Escape.
Ctrl/⌘ B and I format text; Ctrl/⌘ Z and Shift Ctrl/⌘ Z undo and redo visual edits. Markdown
shortcuts work in the visual editor. Tables, reference links, footnotes, frontmatter and
extensions are outside the visual subset: the visual view shows them as their literal Markdown,
so a table appears as lines of pipes. Select source mode to edit them, and use
[`RichTextReader`](rich-text-reader.md) to show them drawn. The Markdown stays intact.

Switching views preserves the supplied Markdown exactly and emits no value change. Visual
content changes emit equivalent Markdown with canonical formatting; unsupported syntax
may be escaped as literal text. External `value` replacements update both views and clear
the previous visual undo history. In the Markdown format, raw HTML is shown as text, never
interpreted, and Lexical JSON is never a persistence format. For HTML, use the HTML format.

`minHeight` and `maxHeight` bound content height in CSS pixels (160 and 480 by default),
excluding the toolbar. Content scrolls beyond `maxHeight`. `resize` enables a vertical grip
in either view (default true); host layout can set outer width with `className` or `style`.
The source switch uses the shared Segmented control: labels and Eye/Code icons at wider
widths, then named icons when that keeps formatting on one row. Formatting wraps only when
the remaining width cannot fit its controls. Segmented still owns focus, names and the
adaptive presentation. The skeleton uses the same control geometry and follows those rows.
The block-style chooser reserves its widest label in the current control font, so switching
between paragraphs, headings, quotes and code blocks does not move the formatting controls.
Spacing, type, borders and corners continue to follow density, UI scale and appearance.

The optional `uploadAttachment(file)` adapter belongs to the application. It uploads a File
and resolves `{ kind: "image" | "link", url, label, id?, width?, height? }`. Images use
`label` as alternative text; other attachments use it as link text. `attachmentAccept`
configures the picker. Inline image files can also be pasted from the clipboard or dropped
at the drop coordinates; `inlineImage(file, source)` decides whether a file from `"picker"`,
`"paste"` or `"drop"` uploads inline (default: files with an `image/` MIME type). Handled
pastes and drops stop propagation so an outer drop zone does not add the file twice; declined
files propagate as usual. While an inline image uploads, a placeholder holds the insertion
point with a local object-URL preview (revoked when settled) and Cancel, or an error message
with Retry and Remove on failure. Placeholders and temporary blob URLs never enter the
exported value, and undo/redo never resurrects a finished upload as pending. `onUploadsChange`
and `editorRef.current?.uploads()` report `{ pending, failed }` counts so the host can block
submission while uploads are incomplete. `onAssetsChange` reports the deduplicated list of
referenced `{ src, id? }` images whenever it changes, including across undo and redo.
The editor shows pending feedback and upload errors for non-inline attachments, and calls
`onAttachmentError` for host reporting.
Only syntactically valid HTTP(S) or relative image URLs are displayed. Links additionally
accept mailto: and tel:. Relative paths, queries and #anchors resolve against the current
page. HTTP(S) addresses require `://` and a valid host; whitespace, malformed percent escapes,
backslashes, executable, data and protocol-relative URLs are rejected. The toolbar displays
an error and leaves the document unchanged. A link without selected text uses its address
as readable link text. Imported unsafe destinations remain in Markdown but have no active href.

While editing, an ordinary click places the caret. Use Ctrl/⌘-click, middle-click, or select
the link and choose Edit link → Open link to open it deliberately. Read-only links open on
a normal click; selecting link text does not navigate. Links open in a new tab with
`noopener,noreferrer`. Disabled documents do not activate links. The component owns basic
URL syntax and scheme safety; the application owns trusted-domain rules, authorization,
custom wording and any other business policy.
Applications own storage, authorization, document IDs, revisions and save operations.

## HTML format

`format="html"` makes the value an HTML fragment, for mail and other documents that must
reach their reader as HTML. `value`, `defaultValue`, `onValueChange`, form submission and the
source view (named HTML) all use HTML; nothing passes through Markdown. Markdown stays the
default, and a Markdown document never loads the HTML code.

```tsx
const quote = useRef<RichTextHandle>(null);

<RichTextInput
  format="html"
  value={html}
  onValueChange={setHtml}
  sanitizeHtml={(html, source) => mySanitizer(html)}
  resolveImage={(src) => attachmentPreviews.get(src)}
  editorRef={quote}
/>;

// Reply above a quoted message, with the caret at the top.
quote.current?.insertHtml(`<blockquote type="cite">${original}</blockquote>`, { preserve: true });
quote.current?.focus("start");
```

The editable part holds paragraphs, line breaks, headings, quotes, code blocks, nested lists,
links, images (with `width` and `height`), bold, italic, underline, strike-through, alignment,
and the text colour, background, font family and size set on a `span` or `font`. The HTML toolbar
adds Font, Font size, Text colour and Highlight colour controls (which collapse into a Text styles
menu at narrow widths); Markdown mode does not load or show them.

| Category | Handling |
| --- | --- |
| Editable markup | `p`, `div` (as paragraph), `br`, `h1`–`h6`, `blockquote`, `pre`, `ul`, `ol` (`start`), `li`, `strong`/`b`, `em`/`i`, `u`, `s`/`del`/`strike`, `code`, `sub`, `sup`, `mark`, `a` (`href`, `title`), `img` (`src`, `alt`, `title`, `width`, `height`), `span`, `font` (`color`, `face`) |
| Kept as-is (`preserve`) | Outermost elements matching `preserve` (default `blockquote[type="cite"]`, `.gmail_quote`, `table`, `[data-preserve]`) are exported unchanged and shown in a sandboxed preview frame |
| Removed by safety floor | `script`, `noscript`, `iframe`, `frame`, `frameset`, `object`, `embed`, `applet`, `base`, `meta`, `link`, `form`, `input`, `button`, `select`, `textarea`, `option`, `dialog`, `template`, `portal`, `svg script`, `math`; `on*` handlers, `srcdoc`, `formaction`; unsafe URL schemes (anything outside `http:`, `https:`, `mailto:`, `tel:`, `cid:`, relative URLs and raster `data:image/*` on `img`); CSS `expression()`, `javascript:`, `behavior:` and `-moz-binding` |
| Inline styles that survive editing | `color`, `background-color`, `font-family`, `font-size`, `font-weight`, `font-style` and `text-decoration` on `span`/`font`; `text-align`, `margin-left` and `padding-inline-start` on editable blocks (`p`, `h1`–`h6`, `blockquote`, `li`). Other inline styles outside kept blocks are dropped. |

`onDiscard(report)` is called when importing HTML (`value`, a paste or `insertHtml`) drops
elements, attributes or inline styles — either in the editor's safety floor or because they are
outside the editable subset outside kept blocks. It receives `{ source, elements, attributes, styles }`
with deduplicated lowercase names, and is not called when nothing was dropped.

Content that must stay as it is goes in a kept block. Each outermost element matching
`preserve` is kept whole and exported exactly as it came in. The default matches a mail
client's quoted message (`blockquote[type="cite"]`, Gmail's `.gmail_quote`), any table, and
`[data-preserve]`; pass `""` to convert everything. Edits elsewhere never rewrite it. A kept
block shows in a sandboxed frame: no scripts, forms or navigation, and a content security policy
that loads only `data:` and `blob:` images, so tracking images and CSS requests stay
blocked. `remoteImages` lets http(s) images load. In dark mode the preview is inverted, with
images restored, as a best effort; the value is unchanged. Above the frame, Edit as text turns
the block into editable content and loses what the editor cannot show, which suits someone
replying inside the quote. Remove deletes it, and both can be undone. The editor keeps a paragraph
before the first kept block and after the last, so the caret always has somewhere to go.

`sanitizeHtml(html, source)` belongs to the application. It runs on every input path (`value`
and reopened drafts, pastes, `insertHtml`) before the editor parses the HTML, and sets the policy
for tags, attributes, CSS and URLs. After it, the editor always removes scripts, frames, forms,
event-handler attributes, `srcdoc` and executable URLs. Source-view text reaches `onValueChange`
as typed and is cleaned when the document takes it in, so sanitize what you send as well.

`resolveImage(src)` returns the address to show an image from (a `blob:` URL of an attachment
for its `cid:` reference), or undefined for a placeholder. Only the preview uses it; the
document keeps the original `src`. With no resolved address and `remoteImages` off, an image shows
as "Image not shown" and its alternative text. In the HTML format, `uploadAttachment` may return a
`cid:` image URL along with a session `id`, `width` and `height`; `id` stays on the editor node
and is reported by `onAssetsChange`, never written into exported HTML or Markdown.

Selecting an image by click or keyboard opens its options popover. Both formats support editing
alternative text, explicitly marking the image decorative (empty `alt`), replacing it through
`uploadAttachment` when provided, and removing it while leaving the caret in place. In the HTML
format, images also gain proportional drag handles and a width field clamped to the editor's
width (with Original size to clear `width` and `height`), plus inline, start, centre and end
alignment exported in mail-client-compatible markup (`text-align: center` / `display: block;
margin: 0 auto`, and direction-aware `align` + `float`) that round-trips on re-import. Every
image edit is undoable with Ctrl/⌘ Z, and no controls appear while `readOnly` or `disabled`.

`htmlToPlainText(html)` writes the plain-text alternative for a `text/plain` part: a blank line
between paragraphs, `> ` before quoted lines, list markers, link addresses after their text,
image alternative text in brackets, and tab-separated table cells. It needs a DOM.

`richTextSchema({ required, maxLength })` validates a Markdown string with shared empty and
required semantics. `maxLength` counts UTF-16 code units, including Markdown syntax.
Use the same limits on the server. Tests cover conversion stability, view preservation,
controlled replacements, read-only source, URL safety, formatting, validation and geometry.

## Mentions and slash commands

Both are off by default. `mentions` opens a list on @ after a space or at the start of a
line; `slashCommands` opens one on / at the start of a block. They use the shared
[Typeahead](typeahead.md): focus stays in the text, and the surface stays a multi-line
`textbox` carrying `aria-activedescendant`. Nothing opens in the Markdown view, or while
read-only or disabled, and neither opens inside code or a link.

```tsx
<RichTextInput
  aria-label="Notes"
  mentions={{
    search: (query, { signal }) => searchPeople(query, signal),
    reserveRows: 5,
  }}
  slashCommands
/>
```

`search` returns rows at once or as a promise, and `signal` aborts when a newer query replaces
this one. The host does the matching. A pick places `insert` (default "@" and the label) in
the document; with `href` it is a Markdown link, so the value stays Markdown.

`slashCommands` takes `true` for the block styles and lists, or your own rows: `block` turns
the current block into that style, `insert` places plain text and `onSelect` runs an action of
your own. Unlike mentions, the editor filters these rows by what is typed.
