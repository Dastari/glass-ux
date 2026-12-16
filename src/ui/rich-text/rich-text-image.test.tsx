// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  $getSelection,
  $isRangeSelection,
  UNDO_COMMAND,
  type LexicalEditor,
} from "lexical";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import RichTextHtmlEditor from "./html-editor.js";
import RichTextEditor from "./rich-text-editor.js";
import type { RichTextAttachment, RichTextInputProps } from "./rich-text.js";

afterEach(cleanup);
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  if (typeof Range !== "undefined" && !Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => new DOMRect();
  }
});
afterAll(() => vi.unstubAllGlobals());

const lexicalEditor = (element: HTMLElement) =>
  (element as HTMLElement & { __lexicalEditor: LexicalEditor }).__lexicalEditor;

const PREVIEW =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const resolvePreview = (src: string) => (src.startsWith("cid:") ? PREVIEW : undefined);

function ControlledHtml(
  props: Partial<RichTextInputProps> & { initial: string; onChange?: (value: string) => void },
) {
  const { initial, onChange, ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <RichTextHtmlEditor
      aria-label="Message"
      resolveImage={resolvePreview}
      {...rest}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

function ControlledMarkdown(
  props: Partial<RichTextInputProps> & { initial: string; onChange?: (value: string) => void },
) {
  const { initial, onChange, ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <RichTextEditor
      aria-label="Document"
      {...rest}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

/** Render HTML in a fresh editor with a hidden form input so we can inspect the re-imported export immediately. */
async function roundTripHtml(html: string, dir?: "rtl" | "ltr") {
  const view = render(
    <div dir={dir}>
      <ControlledHtml initial={html} name="body" />
    </div>,
  );
  const surface = await screen.findByRole("textbox", { name: "Message" });
  // Trigger a harmless alt round-trip check via selecting the image and reading state, or inspect export via an undoable edit + undo.
  const img = surface.querySelector("img")!;
  expect(img).not.toBeNull();
  fireEvent.click(img);
  const altInput = await screen.findByLabelText("Alternative text");
  const originalAlt = (altInput as HTMLInputElement).value;
  fireEvent.change(altInput, { target: { value: `${originalAlt}x` } });
  const editor = lexicalEditor(surface);
  await waitFor(() => {
    const hidden = view.container.querySelector<HTMLInputElement>('input[name="body"]')!;
    expect(hidden.value).not.toBe(html);
  });
  act(() => {
    editor.dispatchCommand(UNDO_COMMAND, undefined);
  });
  await waitFor(() => {
    const hidden = view.container.querySelector<HTMLInputElement>('input[name="body"]')!;
    expect(hidden.value).toBe(html);
  });
  return { view, surface, editor };
}

describe("RichTextInput image editing (HTML format)", () => {
  it("edits alt text, marks decorative, round-trips both, and undoes each step", async () => {
    const values: string[] = [];
    const initial = '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120"></p>';
    const { unmount } = render(
      <ControlledHtml initial={initial} onChange={(next) => values.push(next)} />,
    );
    const surface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(surface.querySelector("img")!);

    const altInput = await screen.findByLabelText("Alternative text");
    expect(altInput).toHaveValue("Berth map");

    // Edit alt text
    fireEvent.change(altInput, { target: { value: "Updated berth map" } });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Updated berth map" width="240" height="120"></p>',
      ),
    );
    const editedHtml = values.at(-1)!;
    expect(editedHtml).not.toMatch(/fa-|data-selected|data-align|contenteditable/);

    // Undo restores previous alt text
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(values.at(-1)).toBe(initial));
    await waitFor(() => expect(altInput).toHaveValue("Berth map"));

    // Mark as decorative (explicit empty alt)
    const decorative = screen.getByRole("checkbox", { name: "Decorative image" });
    expect(decorative).not.toBeChecked();
    fireEvent.click(decorative);
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="" width="240" height="120"></p>',
      ),
    );
    const decorativeHtml = values.at(-1)!;
    expect(decorative).toBeChecked();

    // Undo restores non-decorative alt
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(values.at(-1)).toBe(initial));
    await waitFor(() => expect(decorative).not.toBeChecked());
    unmount();

    // Round-trip edited alt through save -> reopen -> export
    const rtEdited = await roundTripHtml(editedHtml);
    expect(screen.getByLabelText("Alternative text")).toHaveValue("Updated berth map");
    rtEdited.view.unmount();

    // Round-trip decorative (empty alt) through save -> reopen -> export
    const rtDecorative = await roundTripHtml(decorativeHtml);
    expect(screen.getByRole("checkbox", { name: "Decorative image" })).toBeChecked();
    rtDecorative.view.unmount();
  });

  it("resizes proportionally via keyboard width field, clamps bounds, resets to original size, round-trips and undoes", async () => {
    const values: string[] = [];
    const initial = '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120"></p>';
    const { unmount } = render(
      <ControlledHtml initial={initial} onChange={(next) => values.push(next)} />,
    );
    const surface = await screen.findByRole("textbox", { name: "Message" });
    Object.defineProperty(surface, "clientWidth", { value: 400, configurable: true });
    fireEvent.click(surface.querySelector("img")!);

    const widthInput = await screen.findByLabelText("Width");
    expect(widthInput).toHaveValue(240);

    // Resize via Width field -> keeps 2:1 aspect ratio
    fireEvent.change(widthInput, { target: { value: "160" } });
    fireEvent.keyDown(widthInput, { key: "Enter" });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="160" height="80"></p>',
      ),
    );
    const resizedHtml = values.at(-1)!;

    // Clamps to editor width (400)
    fireEvent.change(widthInput, { target: { value: "900" } });
    fireEvent.keyDown(widthInput, { key: "Enter" });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="400" height="200"></p>',
      ),
    );

    // Clamps to sensible minimum (48)
    fireEvent.change(widthInput, { target: { value: "10" } });
    fireEvent.keyDown(widthInput, { key: "Enter" });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="48" height="24"></p>',
      ),
    );

    // Original size clears width and height attributes
    fireEvent.click(screen.getByRole("button", { name: "Original size" }));
    await waitFor(() =>
      expect(values.at(-1)).toBe('<p><img src="cid:map@harbour.example" alt="Berth map"></p>'),
    );
    const originalSizeHtml = values.at(-1)!;
    expect(screen.getByRole("button", { name: "Original size" })).toBeDisabled();

    // Undo restores previous dimensions
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="48" height="24"></p>',
      ),
    );

    // Shift+ArrowRight steps width proportionally from the keyboard
    fireEvent.keyDown(surface, { key: "ArrowRight", shiftKey: true });
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="64" height="32"></p>',
      ),
    );
    unmount();

    // Round-trip resized dimensions
    const rtResized = await roundTripHtml(resizedHtml);
    expect(screen.getByLabelText("Width")).toHaveValue(160);
    rtResized.view.unmount();

    // Round-trip original size (no width/height)
    const rtOriginal = await roundTripHtml(originalSizeHtml);
    expect(screen.getByLabelText("Width")).toHaveValue(null);
    rtOriginal.view.unmount();
  });

  it("aligns inline, start, centre and end, round-trips each in LTR and RTL, and undoes", async () => {
    const values: string[] = [];
    const initial = '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120"></p>';
    const { unmount } = render(
      <ControlledHtml initial={initial} onChange={(next) => values.push(next)} />,
    );
    const surface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(surface.querySelector("img")!);

    // Centre alignment
    fireEvent.click(await screen.findByRole("button", { name: "Centre" }));
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p style="text-align: center"><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" style="display: block; margin: 0 auto"></p>',
      ),
    );
    const centeredHtml = values.at(-1)!;

    // Start alignment (LTR -> physical left)
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" align="left" style="float: left; margin: 0 12px 8px 0"></p>',
      ),
    );
    const startHtml = values.at(-1)!;

    // End alignment (LTR -> physical right)
    fireEvent.click(screen.getByRole("button", { name: "End" }));
    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" align="right" style="float: right; margin: 0 0 8px 12px"></p>',
      ),
    );
    const endHtml = values.at(-1)!;

    // Undo restores Start alignment
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(values.at(-1)).toBe(startHtml));

    // Return to Inline
    fireEvent.click(screen.getByRole("button", { name: "Inline" }));
    await waitFor(() => expect(values.at(-1)).toBe(initial));
    unmount();

    // Round-trip Centre, Start, and End in LTR
    for (const [html, expectedLabel] of [
      [centeredHtml, "Centre"],
      [startHtml, "Start"],
      [endHtml, "End"],
    ] as const) {
      const rt = await roundTripHtml(html);
      expect(screen.getByRole("button", { name: expectedLabel })).toHaveAttribute("aria-pressed", "true");
      rt.view.unmount();
    }

    // RTL: Start exports physical right, End exports physical left, and both round-trip cleanly
    const rtlValues: string[] = [];
    const rtlView = render(
      <div dir="rtl">
        <ControlledHtml initial={initial} onChange={(next) => rtlValues.push(next)} />
      </div>,
    );
    const rtlSurface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(rtlSurface.querySelector("img")!);
    fireEvent.click(await screen.findByRole("button", { name: "Start" }));
    await waitFor(() =>
      expect(rtlValues.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" align="right" style="float: right; margin: 0 0 8px 12px"></p>',
      ),
    );
    const rtlStartHtml = rtlValues.at(-1)!;
    fireEvent.click(screen.getByRole("button", { name: "End" }));
    await waitFor(() =>
      expect(rtlValues.at(-1)).toBe(
        '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" align="left" style="float: left; margin: 0 12px 8px 0"></p>',
      ),
    );
    const rtlEndHtml = rtlValues.at(-1)!;
    rtlView.unmount();

    const rtRtlStart = await roundTripHtml(rtlStartHtml, "rtl");
    expect(screen.getByRole("button", { name: "Start" })).toHaveAttribute("aria-pressed", "true");
    rtRtlStart.view.unmount();

    const rtRtlEnd = await roundTripHtml(rtlEndHtml, "rtl");
    expect(screen.getByRole("button", { name: "End" })).toHaveAttribute("aria-pressed", "true");
    rtRtlEnd.view.unmount();

    // Centring an image beside text does not centre the enclosing paragraph and still round-trips.
    const mixedValues: string[] = [];
    const mixed = render(
      <ControlledHtml
        initial='<p>See <img src="cid:map@harbour.example" alt="Berth map" width="240" height="120"> below.</p>'
        onChange={(next) => mixedValues.push(next)}
      />,
    );
    const mixedSurface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(mixedSurface.querySelector("img")!);
    fireEvent.click(await screen.findByRole("button", { name: "Centre" }));
    await waitFor(() =>
      expect(mixedValues.at(-1)).toBe(
        '<p>See <img src="cid:map@harbour.example" alt="Berth map" width="240" height="120" style="display: block; margin: 0 auto"> below.</p>',
      ),
    );
    const mixedCentered = mixedValues.at(-1)!;
    mixed.unmount();
    const rtMixed = await roundTripHtml(mixedCentered);
    expect(screen.getByRole("button", { name: "Centre" })).toHaveAttribute("aria-pressed", "true");
    rtMixed.view.unmount();
  });

  it("replaces an image through uploadAttachment and undoes cleanly", async () => {
    const uploadAttachment = vi.fn(async (): Promise<RichTextAttachment> => ({
      kind: "image",
      url: "cid:new-map@harbour.example",
      label: "New berth map",
    }));
    const values: string[] = [];
    const initial = '<p><img src="cid:map@harbour.example" alt="Old map" width="240" height="120"></p>';
    render(
      <ControlledHtml
        initial={initial}
        uploadAttachment={uploadAttachment}
        onChange={(next) => values.push(next)}
      />,
    );
    const surface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(surface.querySelector("img")!);

    expect(await screen.findByRole("button", { name: "Replace" })).toBeInTheDocument();
    const fileInput = screen.getByLabelText("Choose replacement image");
    const file = new File(["img"], "new-map.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() =>
      expect(values.at(-1)).toBe('<p><img src="cid:new-map@harbour.example" alt="New berth map"></p>'),
    );
    expect(uploadAttachment).toHaveBeenCalledWith(file);

    // Undo restores previous image URL, alt, and dimensions
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(values.at(-1)).toBe(initial));
  });

  it("removes the image, leaves the caret where it was, and undoes", async () => {
    const values: string[] = [];
    const initial = '<p>Before <img src="cid:map@harbour.example" alt="Berth map"> after</p>';
    render(<ControlledHtml initial={initial} onChange={(next) => values.push(next)} />);
    const surface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(surface.querySelector("img")!);

    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    await waitFor(() => expect(values.at(-1)).toBe("<p>Before  after</p>"));

    // Verify caret is placed right between "Before " and " after" where the image used to be
    // (Lexical merges the two adjacent text nodes after removal and preserves the offset).
    const editor = lexicalEditor(surface);
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      expect($isRangeSelection(selection)).toBe(true);
      if ($isRangeSelection(selection)) {
        expect(selection.isCollapsed()).toBe(true);
        expect(selection.anchor.getNode().getTextContent()).toBe("Before  after");
        expect(selection.anchor.offset).toBe("Before ".length);
      }
    });

    // Undo restores the image
    act(() => {
      editor.dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(values.at(-1)).toBe(initial));
  });

  it("hides resize and alignment controls in Markdown mode while alt, decorative, replace and remove still work", async () => {
    const uploadAttachment = vi.fn(async (): Promise<RichTextAttachment> => ({
      kind: "image",
      url: "https://northstar.example/replaced.png",
      label: "Replaced entrance",
    }));
    const values: string[] = [];
    const initial = "![Building entrance](<https://northstar.example/entrance.png>)";
    render(
      <ControlledMarkdown
        initial={initial}
        uploadAttachment={uploadAttachment}
        onChange={(next) => values.push(next)}
      />,
    );
    const surface = await screen.findByRole("textbox", { name: "Document" });
    fireEvent.click(surface.querySelector("img")!);

    const altInput = await screen.findByLabelText("Alternative text");
    expect(altInput).toHaveValue("Building entrance");
    // HTML-only controls stay hidden in Markdown mode
    expect(screen.queryByLabelText("Width")).toBeNull();
    expect(screen.queryByRole("button", { name: "Original size" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Centre" })).toBeNull();
    expect(screen.queryByRole("slider", { name: "Resize image" })).toBeNull();

    // Alt text edit works in Markdown
    fireEvent.change(altInput, { target: { value: "North entrance" } });
    await waitFor(() =>
      expect(values.at(-1)).toBe("![North entrance](<https://northstar.example/entrance.png>)"),
    );

    // Decorative sets empty alt in Markdown
    fireEvent.click(screen.getByRole("checkbox", { name: "Decorative image" }));
    await waitFor(() =>
      expect(values.at(-1)).toBe("![](<https://northstar.example/entrance.png>)"),
    );

    // Replace works in Markdown
    const fileInput = screen.getByLabelText("Choose replacement image");
    fireEvent.change(fileInput, {
      target: { files: [new File(["img"], "replaced.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(values.at(-1)).toBe("![Replaced entrance](<https://northstar.example/replaced.png>)"),
    );

    // Remove works in Markdown and is undoable
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(values.at(-1)).toBe(""));
    act(() => {
      lexicalEditor(surface).dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() =>
      expect(values.at(-1)).toBe("![Replaced entrance](<https://northstar.example/replaced.png>)"),
    );
  });

  it("shows no controls in read-only or disabled mode", async () => {
    const initial = '<p><img src="cid:map@harbour.example" alt="Berth map" width="240" height="120"></p>';
    const ro = render(<ControlledHtml initial={initial} readOnly />);
    const roSurface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(roSurface.querySelector("img")!);
    expect(screen.queryByLabelText("Alternative text")).toBeNull();
    expect(screen.queryByRole("slider", { name: "Resize image" })).toBeNull();
    ro.unmount();

    render(<ControlledHtml initial={initial} disabled />);
    const disabledSurface = await screen.findByRole("textbox", { name: "Message" });
    fireEvent.click(disabledSurface.querySelector("img")!);
    expect(screen.queryByLabelText("Alternative text")).toBeNull();
    expect(screen.queryByRole("slider", { name: "Resize image" })).toBeNull();
  });
});
