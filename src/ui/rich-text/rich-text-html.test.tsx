// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { $createParagraphNode, $createTextNode, $getRoot, type LexicalEditor } from "lexical";
import { createRef, useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import RichTextHtmlEditor from "./html-editor.js";
import { htmlToPlainText, parseHtml } from "./html.js";
import type { RichTextHandle, RichTextInputProps } from "./rich-text.js";

afterEach(cleanup);
beforeAll(() =>
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  ),
);
afterAll(() => vi.unstubAllGlobals());

const lexicalEditor = (element: HTMLElement) => (element as HTMLElement & { __lexicalEditor: LexicalEditor }).__lexicalEditor;
/** HTML as the browser writes it back after parsing, which is what the editor keeps. */
const normal = (html: string) => parseHtml(html).body.innerHTML;

const NEWSLETTER =
  '<blockquote type="cite"><table width="600" style="border-collapse: collapse; font-family: Georgia, serif;"><tbody><tr><td colspan="2" style="color: #c00; padding: 12px;"><table><tbody><tr><td><a href="https://news.example.test/read" style="background: #06c; color: #fff; padding: 8px 16px; border-radius: 4px;">Read the issue</a></td></tr></tbody></table><img src="cid:logo@example.test" alt="Example Weekly" width="120" height="40"></td></tr></tbody></table><blockquote>An older reply</blockquote></blockquote>';

function Controlled(props: Partial<RichTextInputProps> & { initial: string; onChange?: (value: string) => void }) {
  const { initial, onChange, ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <RichTextHtmlEditor
      aria-label="Message"
      {...rest}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

const type = (editor: LexicalEditor, text: string) =>
  act(() =>
    editor.update(
      () => {
        const paragraph = $createParagraphNode().append($createTextNode(text));
        $getRoot().getFirstChildOrThrow().insertBefore(paragraph);
      },
      { discrete: true },
    ),
  );

describe("HTML format", () => {
  it("keeps a quoted newsletter byte for byte while a reply is typed above it", async () => {
    const values: string[] = [];
    const original = `<p>On 14 December, Example Weekly wrote:</p>${NEWSLETTER}`;
    render(<Controlled initial={original} onChange={(value) => values.push(value)} />);
    const surface = await screen.findByRole("textbox", { name: "Message" });
    expect(await screen.findByRole("button", { name: "Edit as text" })).toBeInTheDocument();
    type(lexicalEditor(surface), "Thanks, see you there.");
    const first = values.at(-1)!;
    expect(first.startsWith("<p>Thanks, see you there.</p><p>On 14 December, Example Weekly wrote:</p>")).toBe(true);
    expect(first).toContain(normal(NEWSLETTER));
    expect(first).not.toMatch(/fa-|class=|data-lexical|contenteditable/);
  });

  it("is stable across export, reopen and export again", async () => {
    const values: string[] = [];
    const { unmount } = render(<Controlled initial={`<p>Intro</p>${NEWSLETTER}`} onChange={(value) => values.push(value)} />);
    type(lexicalEditor(await screen.findByRole("textbox", { name: "Message" })), "Reply");
    const saved = values.at(-1)!;
    unmount();
    const reopened: string[] = [];
    render(<Controlled initial={saved} onChange={(value) => reopened.push(value)} />);
    type(lexicalEditor(await screen.findByRole("textbox", { name: "Message" })), "Second");
    expect(reopened.at(-1)).toBe(`<p>Second</p>${saved}`);
  });

  it("round-trips the editable subset without Markdown", async () => {
    const values: string[] = [];
    const html =
      '<h2>Plan</h2><p style="text-align: center">Centred <strong>bold</strong> <em>italic</em> <s>gone</s> <u>under</u> <span style="color: rgb(200, 0, 0); font-family: Georgia">red serif</span></p>' +
      '<ul><li>One<ul><li>Nested</li></ul></li><li>Two</li></ul><ol start="3"><li>Three</li></ol>' +
      '<p>Line one<br>Line two <a href="https://example.test/a">a link</a>, <img src="cid:chart@example.test" alt="Chart" width="300" height="200"></p><p><br></p><blockquote>Plain quote</blockquote><pre><code>let x = 1 &lt; 2</code></pre>';
    render(<Controlled initial={html} preserve="" onChange={(value) => values.push(value)} />);
    type(lexicalEditor(await screen.findByRole("textbox", { name: "Message" })), "Top");
    expect(values.at(-1)).toBe(
      '<p>Top</p><h2>Plan</h2><p style="text-align: center">Centred <strong>bold</strong> <em>italic</em> <s>gone</s> <u>under</u> <span style="color: rgb(200, 0, 0); font-family: Georgia">red serif</span></p>' +
        '<ul><li>One<ul><li>Nested</li></ul></li><li>Two</li></ul><ol start="3"><li>Three</li></ol>' +
        '<p>Line one<br>Line two <a href="https://example.test/a">a link</a>, <img src="cid:chart@example.test" alt="Chart" width="300" height="200"></p><p><br></p><blockquote>Plain quote</blockquote><pre><code>let x = 1 &lt; 2</code></pre>',
    );
  });

  it("runs the host sanitizer on the value, then removes what could run anyway", async () => {
    const sanitizeHtml = vi.fn((html: string) => html.replace("Secret", "Redacted"));
    const values: string[] = [];
    render(
      <Controlled
        initial={'<p onclick="alert(1)">Secret <a href="javascript:alert(1)">bad</a></p><script>alert(2)</script><table data-preserve onmouseover="x()"><tbody><tr><td><img src="x" onerror="y()"><a href=" java\tscript:z()">z</a></td></tr></tbody></table>'}
        sanitizeHtml={sanitizeHtml}
        onChange={(value) => values.push(value)}
      />,
    );
    type(lexicalEditor(await screen.findByRole("textbox", { name: "Message" })), "Hi");
    expect(sanitizeHtml).toHaveBeenCalledWith(expect.any(String), "value");
    const html = values.at(-1)!;
    expect(html).toContain("Redacted");
    expect(html).not.toMatch(/onclick|onerror|onmouseover|script|javascript/i);
  });

  it("inserts a kept quote below the caret's block and leaves the caret above it", async () => {
    const handle = createRef<RichTextHandle>();
    const values: string[] = [];
    render(<Controlled initial="<p>Hello</p>" editorRef={handle} onChange={(value) => values.push(value)} />);
    await screen.findByRole("textbox", { name: "Message" });
    act(() => handle.current!.focus("end"));
    act(() => handle.current!.insertHtml('<div dir="ltr">Quoted <b>text</b></div>', { preserve: true }));
    await waitFor(() => expect(values.at(-1)).toBe('<p>Hello</p><div dir="ltr">Quoted <b>text</b></div><p><br></p>'));
  });

  it("turns a kept block into editable text, or removes it", async () => {
    const values: string[] = [];
    render(<Controlled initial={`<p>Top</p><table><tbody><tr><td>Cell A</td><td>Cell B</td></tr></tbody></table>`} onChange={(value) => values.push(value)} />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit as text" }));
    await waitFor(() => expect(values.at(-1)).not.toContain("<table"));
    expect(values.at(-1)).toContain("Cell A");
    expect(screen.queryByRole("button", { name: "Edit as text" })).toBeNull();

    cleanup();
    values.length = 0;
    render(<Controlled initial={`<p>Top</p><blockquote type="cite"><p>Old</p></blockquote>`} onChange={(value) => values.push(value)} />);
    fireEvent.click(await screen.findByRole("button", { name: "Remove this content" }));
    await waitFor(() => expect(values.at(-1)).toBe("<p>Top</p><p><br></p>"));
  });

  it("previews kept HTML in a sandboxed frame that loads only resolved images", async () => {
    render(
      <Controlled
        initial={'<blockquote type="cite"><img src="cid:logo@example.test" alt="Logo"><img src="https://tracker.example.test/p.gif" alt=""></blockquote>'}
        resolveImage={(src) => (src === "cid:logo@example.test" ? "blob:https://app.example.test/logo" : undefined)}
      />,
    );
    const frame = (await screen.findByTitle("Preview of content kept with its original formatting")) as HTMLIFrameElement;
    expect(frame.getAttribute("sandbox")).toBe("allow-same-origin");
    const source = frame.getAttribute("srcdoc")!;
    expect(source).toContain("default-src 'none'");
    expect(source).toContain("img-src data: blob:;");
    expect(source).toContain('src="blob:https://app.example.test/logo"');
    expect(source).not.toContain("tracker.example.test");
  });

  it("submits HTML with a form and offers an HTML source view", async () => {
    render(<Controlled initial="<p>Body</p>" name="body" />);
    await screen.findByRole("textbox", { name: "Message" });
    expect(document.querySelector<HTMLInputElement>('input[name="body"]')!.value).toBe("<p>Body</p>");
    fireEvent.click(screen.getByRole("button", { name: "HTML", exact: true }));
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue("<p>Body</p>");
  });
});

describe("htmlToPlainText", () => {
  it("writes a plain-text alternative with quotes, lists, links, images and tables", () => {
    expect(
      htmlToPlainText(
        '<p>Hi <b>Ana</b>,</p><p>See <a href="https://example.test/r">the report</a> and <a href="mailto:ops@example.test">ops@example.test</a>.</p><ul><li>One<ul><li>Nested</li></ul></li><li>Two</li></ul><ol start="3"><li>Three</li></ol><blockquote type="cite"><p>Older</p><p>Message</p></blockquote><table><tr><td>A</td><td>B</td></tr></table><img src="cid:x" alt="Logo">',
      ),
    ).toBe("Hi Ana,\n\nSee the report <https://example.test/r> and ops@example.test.\n\n- One\n  - Nested\n- Two\n3. Three\n\n> Older\n>\n> Message\n\nA\tB\n\n[Logo]");
  });
});
