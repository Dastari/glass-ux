import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  ContainerLab,
  Rules,
  SectionPage,
  Specimen,
  SwapSlot,
  TokenTable,
} from "../kit.js";
import { Button } from "../../ui/button/index.js";
import { Checkbox } from "../../ui/checkbox/index.js";
import { Field } from "../../ui/field/index.js";
import {
  Form,
  FormActions,
  FormStack,
  formBehaviour,
  useAppForm,
} from "../../ui/form/index.js";
import {
  RichTextInput,
  RichTextSkeleton,
  htmlToPlainText,
  richTextSchema,
  type RichTextDiscardReport,
  type RichTextAsset,
  type RichTextHandle,
  type RichTextMention,
  type RichTextUploadsState,
} from "../../ui/rich-text/index.js";
import { Usage } from "./inputs.kit.js";

const DOCUMENT = `## Northstar welcome guide

Check the **site contact** before changing a device. Keep the handover *clear and brief*.

- Record the device name
- Link the [support guide](https://northstar.example/support)
- Add the next step

> Leave enough detail for the next technician.

Use \`device status\` to check the connection.
`;

const TEAM: RichTextMention[] = [
  { id: "mira", label: "Mira Rowan", description: "Site lead", href: "/people/mira" },
  { id: "avery", label: "Avery Quinn", description: "Surveyor", href: "/people/avery" },
  { id: "noor", label: "Noor Haddad", description: "Handover" },
];

const searchTeam = (query: string) =>
  TEAM.filter((person) => person.label.toLowerCase().includes(query.toLowerCase()));

function MentionsDemo() {
  const [markdown, setMarkdown] = useState("Type @ for the team, or / on a new line for block styles.");
  return (
    <div className="w-full max-w-2xl" data-testid="rich-text-typeahead-demo">
      <RichTextInput
        aria-label="Handover notes"
        value={markdown}
        onValueChange={setMarkdown}
        minHeight={120}
        mentions={{ search: searchTeam }}
        slashCommands
      />
      <pre className="sr-only" data-testid="rich-text-typeahead-markdown">{markdown}</pre>
    </div>
  );
}

function DocumentDemo() {
  const [markdown, setMarkdown] = useState(DOCUMENT);
  return (
    <div
      className="flex w-full min-w-0 flex-col gap-3"
      data-testid="rich-text-demo"
    >
      <Field
        label="Welcome guide"
        nativeLabel={false}
        hint="Markdown source is saved."
      >
        <RichTextInput
          value={markdown}
          onValueChange={setMarkdown}
          minHeight={220}
          maxHeight={420}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setMarkdown(DOCUMENT)}>
          Reset document
        </Button>
        <Button
          size="sm"
          onClick={() =>
            setMarkdown(
              "## Updated guide\n\nThis document was replaced by its owner.",
            )
          }
        >
          Load another document
        </Button>
      </div>
      <details>
        <summary>Persisted Markdown</summary>
        <pre className="gallery-usage" data-testid="rich-text-markdown">
          {markdown}
        </pre>
      </details>
    </div>
  );
}

const schema = z.object({
  document: richTextSchema({ required: true, maxLength: 4000 }),
});
function DocumentForm() {
  const [saved, setSaved] = useState("");
  const form = useAppForm({
    ...formBehaviour,
    defaultValues: { document: "" },
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => {
      setSaved(value.document);
    },
  });
  return (
    <div className="w-full" data-testid="rich-text-form-demo">
      <Form form={form} aria-label="Document form">
        <FormStack>
          <form.AppField name="document">
            {(field) => (
              <field.RichTextField
                label="Document"
                hint="Write the handover and save its Markdown."
                minHeight={160}
                maxHeight={320}
              />
            )}
          </form.AppField>
          <FormActions>
            <form.SubmitButton>Save document</form.SubmitButton>
            <form.CancelButton />
          </FormActions>
        </FormStack>
      </Form>
      {saved ? (
        <div role="status">
          Saved Markdown:
          <pre className="gallery-usage" data-testid="rich-text-saved">
            {saved}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

function AttachmentDemo() {
  return (
    <Field
      label="Supporting files"
      nativeLabel={false}
      hint="Demo upload adapter returns a fictional file link. Applications supply storage and authorization."
    >
      <RichTextInput
        defaultValue="Attach a guide or image to this document."
        uploadAttachment={async (file) => ({
          kind: "link",
          url: `https://files.northstar.example/${encodeURIComponent(file.name)}`,
          label: file.name,
        })}
        minHeight={120}
        maxHeight={240}
      />
    </Field>
  );
}

// A fictional newsletter, quoted below a reply: nested tables, a styled link and an embedded logo.
const NEWSLETTER = `<p>On 14 December 2026, Harbour Weekly &lt;news@harbour.example&gt; wrote:</p><blockquote type="cite"><table width="560" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-family: Georgia, serif; color: #1f2933;"><tbody><tr><td style="padding: 16px; background: #eef4fb;"><img src="cid:logo@harbour.example" alt="Harbour Weekly" width="140" height="36"></td></tr><tr><td style="padding: 16px;"><h2 style="margin: 0 0 8px; font-size: 20px;">Ferry timetable changes</h2><p style="margin: 0 0 12px;">From 3 January the early crossing leaves at <b>6:40 am</b>.</p><table cellpadding="0" cellspacing="0"><tbody><tr><td style="border-radius: 4px; background: #0b62c4;"><a href="https://harbour.example/timetable" style="display: inline-block; padding: 8px 16px; color: #ffffff; text-decoration: none;">See the timetable</a></td></tr></tbody></table></td></tr></tbody></table></blockquote>`; // tokens:allow fixture mail written with its own colours

const LOGO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="36"><rect width="140" height="36" rx="6" fill="#0b62c4"/><text x="12" y="24" font-family="Georgia" font-size="15" fill="#fff">Harbour Weekly</text></svg>')}`; // tokens:allow fixture mail written with its own colours
const BERTH_MAP = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect width="240" height="120" rx="8" fill="#e8f1fb"/><rect x="16" y="64" width="208" height="40" rx="6" fill="#0b62c4"/><rect x="32" y="20" width="72" height="32" rx="4" fill="#1f4e79"/><rect x="136" y="20" width="72" height="32" rx="4" fill="#2c6eb5"/><text x="68" y="40" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#fff">Berth A</text><text x="172" y="40" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#fff">Berth B</text><text x="120" y="89" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">Harbour Channel</text></svg>')}`; // tokens:allow fixture diagram written with its own colours
const BERTH_ALT = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect width="240" height="120" rx="8" fill="#eaf6ef"/><rect x="16" y="64" width="208" height="40" rx="6" fill="#1b6b45"/><text x="120" y="42" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#174c33">North Pier</text><text x="120" y="89" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">Revised Crossing</text></svg>')}`; // tokens:allow fixture diagram written with its own colours
const resolveLogo = (src: string) =>
  src === "cid:logo@harbour.example"
    ? LOGO
    : src === "cid:berth-map@harbour.example"
      ? BERTH_MAP
      : src === "cid:berth-alt@harbour.example"
        ? BERTH_ALT
        : undefined;

const IMAGE_NOTE =
  '<p>Updated berth plan for the early crossing:</p><p><img src="cid:berth-map@harbour.example" alt="Harbour berth map" width="240" height="120"></p><p>Boarding opens ten minutes before departure.</p>';

function HtmlImageDemo() {
  const [html, setHtml] = useState(IMAGE_NOTE);
  return (
    <div className="flex w-full min-w-0 flex-col gap-3" data-testid="rich-text-image-demo">
      <RichTextInput
        aria-label="Berth notice"
        format="html"
        value={html}
        onValueChange={setHtml}
        resolveImage={resolveLogo}
        uploadAttachment={async (file) => ({
          kind: "image",
          url: "cid:berth-alt@harbour.example",
          label: file.name.replace(/\.[^.]+$/, "") || "Revised berth diagram",
        })}
        minHeight={220}
        maxHeight={480}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setHtml(IMAGE_NOTE)}>
          Reset
        </Button>
      </div>
      <details>
        <summary>HTML value</summary>
        <pre className="gallery-usage" data-testid="rich-text-image-value">
          {html}
        </pre>
      </details>
    </div>
  );
}

function formatDiscard(report: RichTextDiscardReport | null) {
  if (!report) return "None";
  const parts = [
    report.elements.length ? `elements: ${report.elements.join(", ")}` : "",
    report.attributes.length ? `attributes: ${report.attributes.join(", ")}` : "",
    report.styles.length ? `styles: ${report.styles.join(", ")}` : "",
  ].filter(Boolean);
  return `${report.source} — ${parts.join("; ")}`;
}

function HtmlMailDemo() {
  const [html, setHtml] = useState(`<p><br></p>${NEWSLETTER}`);
  const [discarded, setDiscarded] = useState<RichTextDiscardReport | null>(null);
  const editor = useRef<RichTextHandle>(null);
  return (
    <div className="flex w-full min-w-0 flex-col gap-3" data-testid="rich-text-html-demo">
      <RichTextInput
        aria-label="Reply"
        format="html"
        value={html}
        onValueChange={setHtml}
        onDiscard={setDiscarded}
        resolveImage={resolveLogo}
        editorRef={editor}
        placeholder="Write a reply…"
        minHeight={200}
        maxHeight={520}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => editor.current?.focus("start")}>
          Reply at the top
        </Button>
        <Button
          size="sm"
          onClick={() => {
            setDiscarded(null);
            setHtml(`<p><br></p>${NEWSLETTER}`);
          }}
        >
          Reset
        </Button>
      </div>
      <details>
        <summary>HTML value</summary>
        <pre className="gallery-usage" data-testid="rich-text-html-value">
          {html}
        </pre>
      </details>
      <details>
        <summary>Plain-text alternative</summary>
        <pre className="gallery-usage" data-testid="rich-text-html-text">
          {htmlToPlainText(html)}
        </pre>
      </details>
      <details>
        <summary>Last discarded content</summary>
        <pre className="gallery-usage" data-testid="rich-text-html-discarded">
          {formatDiscard(discarded)}
        </pre>
      </details>
    </div>
  );
}

function InlineImageUploadsDemo() {
  const [html, setHtml] = useState("<p>Paste or drop an image into this reply.</p>");
  const [uploads, setUploads] = useState<RichTextUploadsState>({ pending: 0, failed: 0 });
  const [assets, setAssets] = useState<RichTextAsset[]>([]);
  const [failNext, setFailNext] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const editor = useRef<RichTextHandle>(null);
  const nextAsset = useRef(0);
  const failedOnce = useRef(new Set<string>());
  const previews = useRef(new Map<string, string>());
  const failNextRef = useRef(failNext);
  failNextRef.current = failNext;

  useEffect(() => {
    const map = previews.current;
    return () => {
      for (const url of map.values()) {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      }
      map.clear();
    };
  }, []);

  const resolveImage = useCallback(
    (src: string) => {
      void previewVersion;
      return previews.current.get(src);
    },
    [previewVersion],
  );

  const uploadAttachment = useCallback(async (file: File) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const shouldFailName =
      /fail/i.test(file.name) && !failedOnce.current.has(file.name);
    if (failNextRef.current || shouldFailName) {
      if (shouldFailName) failedOnce.current.add(file.name);
      if (failNextRef.current) setFailNext(false);
      throw new Error("Upload timed out — retry when ready.");
    }
    const id = `asset-${++nextAsset.current}`;
    const src = `cid:${id}@northstar.example`;
    const preview = URL.createObjectURL(file);
    previews.current.set(src, preview);
    setPreviewVersion((v) => v + 1);
    return {
      kind: "image" as const,
      url: src,
      label: file.name.replace(/\.[^.]+$/, "") || "Uploaded image",
      id,
      width: 160,
      height: 90,
    };
  }, []);

  const blocked = uploads.pending > 0 || uploads.failed > 0;

  return (
    <div className="flex w-full min-w-0 flex-col gap-3" data-testid="rich-text-uploads-demo">
      <RichTextInput
        aria-label="Message with inline images"
        format="html"
        value={html}
        onValueChange={setHtml}
        uploadAttachment={uploadAttachment}
        resolveImage={resolveImage}
        onUploadsChange={setUploads}
        onAssetsChange={setAssets}
        editorRef={editor}
        minHeight={140}
        maxHeight={320}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Checkbox
            label="Fail next upload"
            checked={failNext}
            onCheckedChange={setFailNext}
          />
          <span
            className="text-xs text-[var(--fg-muted)]"
            data-numeric
            data-testid="rich-text-uploads-status"
          >
            Pending: {uploads.pending} · Failed: {uploads.failed}
          </span>
        </div>
        <Button
          size="sm"
          variant="primary"
          disabled={blocked}
          onClick={() => setSent(html)}
        >
          Send
        </Button>
      </div>
      <div className="text-xs text-[var(--fg-muted)]" data-testid="rich-text-uploads-assets">
        Referenced assets:{" "}
        {assets.length
          ? assets.map((asset) => (asset.id ? `${asset.src} (${asset.id})` : asset.src)).join(" · ")
          : "None"}
      </div>
      {sent !== null ? (
        <div className="text-xs text-[var(--fg-muted)]" data-testid="rich-text-uploads-sent">
          Sent ({assets.length})
        </div>
      ) : null}
      <details>
        <summary>HTML value</summary>
        <pre className="gallery-usage" data-testid="rich-text-uploads-value">
          {html}
        </pre>
      </details>
    </div>
  );
}

function QuoteDemo() {
  const [markdown, setMarkdown] = useState(
    "> Keep the original speaker’s wording clear.\n\nAdd your response below the quotation.",
  );
  return (
    <div
      className="flex w-full min-w-0 flex-col gap-3"
      data-testid="rich-text-quote-demo"
    >
      <Field
        label="Quoted passage"
        nativeLabel={false}
        hint="Choose Block style → Quote to quote a paragraph, or Paragraph to return to body text."
      >
        <RichTextInput
          value={markdown}
          onValueChange={setMarkdown}
          minHeight={120}
          maxHeight={240}
        />
      </Field>
      <details>
        <summary>Persisted Markdown</summary>
        <pre className="gallery-usage" data-testid="rich-text-quote-markdown">
          {markdown}
        </pre>
      </details>
    </div>
  );
}

export default function RichTextSection() {
  return (
    <SectionPage>
      <Specimen
        title="Edit a document"
        description="Visual editing is the default. Select text to format it, change the paragraph style, or use Ctrl/⌘ B and I. Markdown source is another presentation of the same value."
        layout="stack"
      >
        <DocumentDemo />
      </Specimen>
      <Specimen
        title="In a form"
        description="Validation starts when focus leaves the complete editor. Empty documents are rejected; saving receives a Markdown string."
        layout="stack"
      >
        <DocumentForm />
      </Specimen>
      <Specimen
        title="Quoted text"
        description="Quote paragraphs with the Block style menu or type > followed by a space. Quotations stay editable and save as Markdown blockquotes."
        layout="stack"
      >
        <QuoteDemo />
      </Specimen>
      <Specimen
        title="HTML mail"
        description='format="html" keeps the value in HTML. A quoted message or table is kept as it came, in an isolated preview, and exported unchanged while the reply above it is edited; Edit as text makes it editable and loses what the editor cannot show. Images with cid: addresses show through resolveImage.'
        layout="stack"
      >
        <HtmlMailDemo />
      </Specimen>
      <Specimen
        title="Inline image uploads"
        description="Paste, drop or pick an image to upload asynchronously in place. Placeholders track pending and failed uploads without entering the exported value, and Send stays disabled until every upload settles."
        layout="stack"
      >
        <InlineImageUploadsDemo />
      </Specimen>
      <Specimen
        title="Inline images"
        description="Select an image to edit alternative text, mark it decorative, resize proportionally, align it or replace and remove it. Every change can be undone."
        layout="stack"
      >
        <HtmlImageDemo />
      </Specimen>
      <Specimen
        title="Attachments"
        description="A host upload adapter adds image or file URLs to Markdown. Glass UX does not store files or grant upload authority."
        layout="stack"
      >
        <AttachmentDemo />
      </Specimen>
      <Specimen
        title="Mentions and slash commands"
        description="Opt in with mentions and slashCommands. Focus stays in the text; the host supplies the people, and a mention with an address becomes a Markdown link."
      >
        <MentionsDemo />
      </Specimen>
      <Specimen title="States" layout="stack">
        <Field label="Empty document" nativeLabel={false}>
          <RichTextInput minHeight={100} maxHeight={220} />
        </Field>
        <Field
          label="Invalid document"
          nativeLabel={false}
          error="Write a document"
        >
          <RichTextInput invalid minHeight={100} maxHeight={220} />
        </Field>
        <Field label="Read-only document" nativeLabel={false}>
          <RichTextInput
            defaultValue={
              "## Published guide\n\nRead, select or inspect the **Markdown source**. Open the [support guide](https://northstar.example/support)."
            }
            readOnly
            minHeight={100}
            maxHeight={220}
          />
        </Field>
        <Field label="Disabled document" nativeLabel={false}>
          <RichTextInput
            defaultValue="This guide is unavailable while the workspace loads. [Support guide](https://northstar.example/support)."
            disabled
            minHeight={100}
            maxHeight={220}
          />
        </Field>
        <Field label="Visual only" nativeLabel={false}>
          <RichTextInput
            sourceView={false}
            defaultValue="A compact **visual editor** with the same Markdown value."
            minHeight={100}
            maxHeight={220}
          />
        </Field>
      </Specimen>
      <Specimen
        title="Loading geometry"
        description="The skeleton retains the toolbar and content height."
        layout="stack"
      >
        <SwapSlot
          id="rich-text-loading"
          skeleton={<RichTextSkeleton minHeight={160} />}
          loaded={
            <RichTextInput
              defaultValue="The **document** is ready."
              minHeight={160}
              maxHeight={160}
            />
          }
        />
      </Specimen>
      <ContainerLab
        presets={[
          { id: "tile", label: "Tile 280×320", width: 280, height: 320 },
          { id: "pane", label: "Pane 720×480", width: 720, height: 480 },
          { id: "tall", label: "Tall narrow 240×640", width: 240, height: 640 },
        ]}
        description="Formatting buttons wrap within the container; the source switch adapts with Segmented. Content scrolls after its maximum height, and either view can be resized vertically."
      >
        <div className="p-2">
          <RichTextInput
            aria-label="Container document"
            defaultValue={
              "## Shared guide\n\nA paragraph with **bold text**, a [link](https://northstar.example) and a next step."
            }
            minHeight={100}
            maxHeight={180}
          />
        </div>
      </ContainerLab>
      <Usage
        code={`import { RichTextInput, richTextSchema } from "glass-ux/rich-text"\n\nconst schema = z.object({ document: richTextSchema({ required: true, maxLength: 4000 }) })\n\n<form.AppField name="document">\n  {(field) => <field.RichTextField label="Document" />}\n</form.AppField>\n\n<RichTextInput value={markdown} onValueChange={setMarkdown} />`}
      />
      <Specimen
        title="Markdown support"
        layout="stack"
        description="Paragraphs, headings, quotes, fenced code, inline formatting, ordered, unordered and task lists, links and images. The paragraph menu creates headings 1–3."
      >
        <p>
          Switching views preserves the supplied source exactly. Visual edits
          emit equivalent Markdown with canonical formatting. Raw HTML is never
          rendered. Tables, reference links, footnotes, frontmatter and other
          extensions are available as literal source; use Markdown view when
          authoring those constructs.
        </p>
      </Specimen>
      <Rules
        do={[
          "Save the Markdown string and let the host own document revisions and file storage.",
          "Use RichTextField in typed forms and label bare inputs.",
          "Use Markdown view for syntax outside the documented visual subset.",
          "Use RichTextReader, not a read-only input, to show a document that nobody edits on that screen.",
          "Provide meaningful alternative text for images.",
        ]}
        dont={[
          "Persist Lexical JSON or HTML as this field's value.",
          "Treat an upload adapter as permission to access a file or storage service.",
          "Use links with executable or data URL schemes.",
        ]}
      />
      <TokenTable
        tokens={[
          ["--control-px-md", "Content inset"],
          ["--radius-control", "Editor corners"],
          ["--border-width", "Editor and toolbar line weight"],
          ["--type-body-line", "Document line height"],
          ["--accent-text", "Links and active formatting"],
        ]}
      />
    </SectionPage>
  );
}
