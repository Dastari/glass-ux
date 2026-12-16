// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { $getRoot, type LexicalEditor } from "lexical";
import { createRef, useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import RichTextHtmlEditor from "./html-editor.js";
import RichTextEditor from "./rich-text-editor.js";
import type { RichTextDiscardReport, RichTextHandle, RichTextInputProps } from "./rich-text.js";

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

function ControlledHtml(props: Partial<RichTextInputProps> & { initial: string; onChange?: (value: string) => void }) {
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

const selectAllText = (editor: LexicalEditor) =>
  act(() =>
    editor.update(
      () => {
        $getRoot().select(0, $getRoot().getChildrenSize());
      },
      { discrete: true },
    ),
  );

describe("HTML text style controls", () => {
  it("applies text colour, highlight, font family and font size, exports, re-imports and clears each", async () => {
    const values: string[] = [];
    const { unmount } = render(<ControlledHtml initial="<p>Hello world</p>" onChange={(value) => values.push(value)} />);
    const surface = await screen.findByRole("textbox", { name: "Message" });
    const editor = lexicalEditor(surface);

    // Text colour
    selectAllText(editor);
    fireEvent.click(screen.getByRole("button", { name: "Text colour: Automatic" }));
    fireEvent.click(await screen.findByRole("button", { name: "Red" }));
    await waitFor(() => expect(values.at(-1)).toContain("color: #b91c1c"));
    expect(screen.getByRole("button", { name: "Text colour: Red" })).toBeInTheDocument();

    // Highlight colour
    selectAllText(editor);
    fireEvent.click(screen.getByRole("button", { name: "Highlight colour: None" }));
    fireEvent.click(await screen.findByRole("button", { name: "Yellow" }));
    await waitFor(() => expect(values.at(-1)).toContain("background-color: #fef08a"));
    expect(screen.getByRole("button", { name: "Highlight colour: Yellow" })).toBeInTheDocument();

    // Font family
    selectAllText(editor);
    fireEvent.click(screen.getByRole("button", { name: "Font: Default" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Serif" }));
    await waitFor(() => expect(values.at(-1)).toContain("font-family: Georgia"));
    expect(screen.getByRole("button", { name: "Font: Serif" })).toBeInTheDocument();

    // Font size
    selectAllText(editor);
    fireEvent.click(screen.getByRole("button", { name: "Font size: Normal" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Large" }));
    await waitFor(() => expect(values.at(-1)).toContain("font-size: 18px"));
    expect(screen.getByRole("button", { name: "Font size: Large" })).toBeInTheDocument();

    const exported = values.at(-1)!;
    unmount();

    // Re-import keeps all four styles and reflects them on the toolbar controls.
    const onDiscard = vi.fn();
    const reopenedValues: string[] = [];
    render(<ControlledHtml initial={exported} onDiscard={onDiscard} onChange={(value) => reopenedValues.push(value)} />);
    const reopenedSurface = await screen.findByRole("textbox", { name: "Message" });
    const reopenedEditor = lexicalEditor(reopenedSurface);
    selectAllText(reopenedEditor);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Text colour: Red" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Highlight colour: Yellow" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Font: Serif" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Font size: Large" })).toBeInTheDocument();
    });
    expect(onDiscard).not.toHaveBeenCalled();

    // Clearing each style removes it from exported HTML.
    fireEvent.click(screen.getByRole("button", { name: "Text colour: Red" }));
    fireEvent.click(await screen.findByRole("button", { name: "Automatic" }));
    await waitFor(() => expect(reopenedValues.at(-1)).not.toContain("color: rgb(185"));
    expect(reopenedValues.at(-1)).not.toMatch(/(?<![a-z-])color:/);

    selectAllText(reopenedEditor);
    fireEvent.click(screen.getByRole("button", { name: "Highlight colour: Yellow" }));
    fireEvent.click(await screen.findByRole("button", { name: "None" }));
    await waitFor(() => expect(reopenedValues.at(-1)).not.toContain("background-color:"));

    selectAllText(reopenedEditor);
    fireEvent.click(screen.getByRole("button", { name: "Font: Serif" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Default" }));
    await waitFor(() => expect(reopenedValues.at(-1)).not.toContain("font-family:"));

    selectAllText(reopenedEditor);
    fireEvent.click(screen.getByRole("button", { name: "Font size: Large" }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Normal" }));
    await waitFor(() => expect(reopenedValues.at(-1)).toBe("<p>Hello world</p>"));
  });

  it("applies custom colour via ColorPicker and updates a repeated substring selection", async () => {
    const values: string[] = [];
    render(<ControlledHtml initial="<p>Hello world</p>" onChange={(value) => values.push(value)} />);
    const surface = await screen.findByRole("textbox", { name: "Message" });
    const editor = lexicalEditor(surface);

    // Select only "world" (split TextNode on first patch).
    act(() =>
      editor.update(
        () => {
          const paragraph = $getRoot().getFirstChildOrThrow();
          paragraph.select(0, 1);
          const text = paragraph.getFirstChildOrThrow();
          if ("select" in text && typeof text.select === "function") text.select(6, 11);
        },
        { discrete: true },
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Text colour: Automatic" }));
    fireEvent.click(await screen.findByRole("button", { name: "Custom colour" }));
    const hexInput = await screen.findByRole("textbox", { name: /Hex/i });
    fireEvent.change(hexInput, { target: { value: "#336699" } });
    fireEvent.blur(hexInput);
    await waitFor(() => expect(values.at(-1)).toContain("color: #336699"));

    // Second change on the already-split node updates the same substring cleanly.
    fireEvent.change(hexInput, { target: { value: "#114422" } });
    fireEvent.blur(hexInput);
    await waitFor(() => expect(values.at(-1)).toContain("color: #114422"));
    expect(values.at(-1)).toContain("Hello <span");
  });

  it("does not render text style controls in Markdown mode", async () => {
    render(<RichTextEditor aria-label="Markdown" value="Plain **markdown**" />);
    await screen.findByRole("textbox", { name: "Markdown" });
    expect(screen.queryByRole("button", { name: /^Font:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Font size:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Text colour:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Highlight colour:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Text styles" })).toBeNull();
  });
});

describe("HTML onDiscard reporting", () => {
  it("reports unsafe floor removals and unsupported editable styles on value import", async () => {
    const reports: RichTextDiscardReport[] = [];
    render(
      <ControlledHtml
        initial={
          '<script>alert(1)</script><p onclick="x()"><a href="javascript:alert(2)">Bad</a></p><div style="border: 1px solid #ccc; padding: 8px">Box</div>'
        }
        onDiscard={(report) => reports.push(report)}
      />,
    );
    await screen.findByRole("textbox", { name: "Message" });
    await waitFor(() => expect(reports).toHaveLength(1));
    expect(reports[0]).toEqual({
      source: "value",
      elements: ["script"],
      attributes: expect.arrayContaining(["onclick", "href"]),
      styles: expect.arrayContaining(["border", "padding"]),
    });
  });

  it("is not called for clean supported HTML or kept blocks", async () => {
    const onDiscard = vi.fn();
    render(
      <ControlledHtml
        initial={
          '<p style="text-align: center"><span style="color: #b91c1c; background-color: #fef08a; font-family: Georgia, serif; font-size: 18px">Clean</span></p><blockquote type="cite"><table style="border: 1px solid #000"><tbody><tr><td>Kept</td></tr></tbody></table></blockquote>'
        }
        onDiscard={onDiscard}
      />,
    );
    await screen.findByRole("textbox", { name: "Message" });
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("is not called for an aligned, sized image the editor exported", async () => {
    const onDiscard = vi.fn();
    const values: string[] = [];
    render(
      <ControlledHtml
        initial={
          '<p><img src="https://example.test/a.png" alt="Map" width="120" height="60" style="display: block; margin: 0 auto"></p><p>Next <img src="https://example.test/b.png" alt="Pin" align="left" style="float: left; margin: 0 8px 8px 0"> line</p>'
        }
        onDiscard={onDiscard}
        onChange={(value) => values.push(value)}
      />,
    );
    await screen.findByRole("textbox", { name: "Message" });
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("reports discards on insertHtml (both editable and preserved)", async () => {
    const handle = createRef<RichTextHandle>();
    const reports: RichTextDiscardReport[] = [];
    render(<ControlledHtml initial="<p>Top</p>" editorRef={handle} onDiscard={(report) => reports.push(report)} />);
    await screen.findByRole("textbox", { name: "Message" });
    expect(reports).toHaveLength(0);

    act(() => handle.current!.insertHtml('<div style="border: 2px dashed red">Note</div>'));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toEqual({
      source: "insert",
      elements: [],
      attributes: [],
      styles: ["border"],
    });

    act(() => handle.current!.insertHtml('<table onclick="boom()"><tbody><tr><td>Cell</td></tr></tbody></table>', { preserve: true }));
    expect(reports).toHaveLength(2);
    expect(reports[1]).toEqual({
      source: "insert",
      elements: [],
      attributes: ["onclick"],
      styles: [],
    });
  });
});
