// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  $createRangeSelection,
  $getRoot,
  $isParagraphNode,
  $isTextNode,
  $setSelection,
  REDO_COMMAND,
  UNDO_COMMAND,
  type LexicalEditor,
} from "lexical";
import { createRef, useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { FileDrop } from "../file-drop/index.js";
import RichTextHtmlEditor from "./html-editor.js";
import RichTextEditor from "./rich-text-editor.js";
import type {
  RichTextAsset,
  RichTextAttachment,
  RichTextHandle,
  RichTextInputProps,
  RichTextUploadsState,
} from "./rich-text.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const lexicalEditor = (element: HTMLElement) =>
  (element as HTMLElement & { __lexicalEditor: LexicalEditor }).__lexicalEditor;

function makeDataTransfer(files: File[], types: string[] = ["Files"]) {
  return {
    files,
    types,
    items: files.map((file) => ({ kind: "file", type: file.type, getAsFile: () => file })),
    getData: () => "",
    dropEffect: "none",
  } as unknown as DataTransfer;
}

function dispatchPaste(target: HTMLElement, files: File[]) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as Event & {
    clipboardData: DataTransfer;
  };
  Object.defineProperty(event, "clipboardData", { value: makeDataTransfer(files) });
  target.dispatchEvent(event);
  return event;
}

function dispatchDrop(target: HTMLElement, files: File[], coords = { x: 0, y: 0 }) {
  const event = new Event("drop", { bubbles: true, cancelable: true }) as Event & {
    dataTransfer: DataTransfer;
    clientX: number;
    clientY: number;
  };
  Object.defineProperty(event, "dataTransfer", { value: makeDataTransfer(files) });
  Object.defineProperty(event, "clientX", { value: coords.x });
  Object.defineProperty(event, "clientY", { value: coords.y });
  target.dispatchEvent(event);
  return event;
}

function ControlledEditor({
  format = "html",
  initial = "",
  onChange,
  ...rest
}: Partial<RichTextInputProps> & {
  format?: "html" | "markdown";
  initial?: string;
  onChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const Engine = format === "html" ? RichTextHtmlEditor : RichTextEditor;
  return (
    <Engine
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

let createdObjectUrls: string[] = [];
let revokedObjectUrls: string[] = [];
let origCreateObjectURL: typeof URL.createObjectURL | undefined;
let origRevokeObjectURL: typeof URL.revokeObjectURL | undefined;

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
  }
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as DOMRectList;
  }
  origCreateObjectURL = URL.createObjectURL;
  origRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
    const url = `blob:https://test.invalid/${createdObjectUrls.length + 1}-${(blob as File).name ?? "file"}`;
    createdObjectUrls.push(url);
    return url;
  });
  URL.revokeObjectURL = vi.fn((url: string) => {
    revokedObjectUrls.push(url);
  });
});

afterEach(() => {
  cleanup();
  createdObjectUrls = [];
  revokedObjectUrls = [];
  delete (document as Document & { caretRangeFromPoint?: unknown }).caretRangeFromPoint;
});

afterAll(() => {
  vi.unstubAllGlobals();
  if (origCreateObjectURL) URL.createObjectURL = origCreateObjectURL;
  if (origRevokeObjectURL) URL.revokeObjectURL = origRevokeObjectURL;
});

describe("RichTextInput inline image uploads", () => {
  it("pastes an image at the caret, holds its spot while typing elsewhere, excludes placeholders and blob URLs, and revokes preview URLs", async () => {
    const pending = deferred<RichTextAttachment>();
    const values: string[] = [];
    const uploadStates: RichTextUploadsState[] = [];
    const handle = createRef<RichTextHandle>();
    const previews = new Map<string, string>();
    const file = new File(["png"], "diagram.png", { type: "image/png" });

    render(
      <ControlledEditor
        format="html"
        initial="<p>Alpha Beta</p>"
        editorRef={handle}
        onChange={(v) => values.push(v)}
        onUploadsChange={(state) => uploadStates.push(state)}
        resolveImage={(src) => previews.get(src)}
        uploadAttachment={() => pending.promise}
      />,
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });
    const editor = lexicalEditor(surface);

    // Place caret between "Alpha " and "Beta" (offset 6).
    act(() => {
      editor.update(
        () => {
          const p = $getRoot().getFirstChildOrThrow();
          if ($isParagraphNode(p)) {
            const text = p.getFirstChild();
            if ($isTextNode(text)) {
              const sel = $createRangeSelection();
              sel.anchor.set(text.getKey(), 6, "text");
              sel.focus.set(text.getKey(), 6, "text");
              $setSelection(sel);
            }
          }
        },
        { discrete: true },
      );
    });

    const pasteEvent = dispatchPaste(surface, [file]);
    expect(pasteEvent.defaultPrevented).toBe(true);

    // Pending placeholder appears with local object URL preview and Cancel button.
    expect(await screen.findByText("Uploading diagram.png…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(createdObjectUrls).toHaveLength(1);
    expect(surface.querySelector("img.fa-rich-text-upload-thumb")).toHaveAttribute(
      "src",
      createdObjectUrls[0],
    );

    // Host counts report pending = 1; value has NO placeholder and NO blob URL.
    expect(uploadStates.at(-1)).toEqual({ pending: 1, failed: 0 });
    expect(handle.current?.uploads()).toEqual({ pending: 1, failed: 0 });
    expect(values).toEqual([]);

    // User keeps typing at the end while the upload is still in flight.
    act(() => {
      editor.update(
        () => {
          $getRoot().selectEnd().insertText(" Gamma");
        },
        { discrete: true },
      );
    });
    expect(values.at(-1)).toBe("<p>Alpha Beta Gamma</p>");
    expect(values.at(-1)).not.toContain("blob:");
    expect(values.at(-1)).not.toContain("Uploading");

    // Upload resolves with a cid: URL, asset id and dimensions.
    previews.set("cid:diagram@northstar.example", "data:image/png;base64,iVBORw0KGgo=");
    await act(async () => {
      pending.resolve({
        kind: "image",
        url: "cid:diagram@northstar.example",
        label: "Network diagram",
        id: "asset-42",
        width: 320,
        height: 180,
      });
      await pending.promise;
    });

    await waitFor(() =>
      expect(values.at(-1)).toBe(
        '<p>Alpha <img src="cid:diagram@northstar.example" alt="Network diagram" width="320" height="180">Beta Gamma</p>',
      ),
    );
    // Neither asset id nor blob preview URL leaks into the exported HTML.
    expect(values.at(-1)).not.toContain("asset-42");
    expect(values.at(-1)).not.toContain("blob:");
    // Temporary preview URL was revoked.
    expect(revokedObjectUrls).toContain(createdObjectUrls[0]);
    // Image id IS preserved in Lexical JSON for the session.
    const serialized = JSON.stringify(editor.getEditorState().toJSON());
    expect(serialized).toContain('"id":"asset-42"');
    expect(serialized).not.toContain("blob:");
    // Counts settled back to zero.
    expect(uploadStates.at(-1)).toEqual({ pending: 0, failed: 0 });
    expect(handle.current?.uploads()).toEqual({ pending: 0, failed: 0 });
  });

  it("drops an image at the drop coordinates in Markdown format and excludes placeholders from Markdown", async () => {
    const pending = deferred<RichTextAttachment>();
    const values: string[] = [];
    const file = new File(["png"], "site.png", { type: "image/png" });

    render(
      <ControlledEditor
        format="markdown"
        initial="Before After"
        onChange={(v) => values.push(v)}
        uploadAttachment={() => pending.promise}
      />,
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });
    const textNode = surface.querySelector("p span")?.firstChild;
    expect(textNode).toBeTruthy();

    // Mock caretRangeFromPoint to place the drop between "Before " and "After".
    (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint =
      vi.fn(() => {
        const range = document.createRange();
        range.setStart(textNode!, 7);
        range.collapse(true);
        return range;
      });

    const dropEvent = dispatchDrop(surface, [file], { x: 42, y: 18 });
    expect(dropEvent.defaultPrevented).toBe(true);
    expect(await screen.findByText("Uploading site.png…")).toBeInTheDocument();
    // Placeholder never emits into Markdown value.
    expect(values).toEqual([]);

    await act(async () => {
      pending.resolve({
        kind: "image",
        url: "https://files.northstar.example/site.png",
        label: "Site map",
        id: "md-1",
      });
      await pending.promise;
    });

    await waitFor(() =>
      expect(values.at(-1)).toBe("Before ![Site map](<https://files.northstar.example/site.png>)After"),
    );
    expect(values.at(-1)).not.toContain("md-1");
    expect(values.at(-1)).not.toContain("blob:");
  });

  it("stops propagation for accepted inline images and lets host-declined files propagate to outer drop zones", async () => {
    const outerFiles = vi.fn();
    const outerPaste = vi.fn();
    const declined = vi.fn();
    const upload = vi.fn(async (file: File) => ({
      kind: "image" as const,
      url: `https://files.northstar.example/${file.name}`,
      label: file.name,
    }));

    const { rerender } = render(
      <div onPaste={outerPaste}>
        <FileDrop onFiles={outerFiles} aria-label="Outer attachments" />
        <div
          onDrop={(event) => {
            event.preventDefault();
            outerFiles([...event.dataTransfer.files], []);
          }}
        >
          <ControlledEditor
            format="markdown"
            initial="Body"
            uploadAttachment={upload}
            onDeclinedFiles={declined}
            inlineImage={(file, source) => file.type === "image/png" && source !== "picker"}
          />
        </div>
      </div>,
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });

    // Accepted PNG drop: handled inline, outer drop handler does NOT receive it (no duplicate).
    const png = new File(["img"], "photo.png", { type: "image/png" });
    const acceptedDrop = dispatchDrop(surface, [png]);
    expect(acceptedDrop.defaultPrevented).toBe(true);
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(outerFiles).not.toHaveBeenCalled();

    // Declined PDF drop: NOT handled inline, bubbles to outer drop handler.
    const pdf = new File(["pdf"], "manual.pdf", { type: "application/pdf" });
    const declinedDrop = dispatchDrop(surface, [pdf]);
    expect(declinedDrop.defaultPrevented).toBe(true); // outer handler called preventDefault
    expect(upload).toHaveBeenCalledTimes(1);
    expect(outerFiles).toHaveBeenCalledWith([pdf], []);

    // Declined paste (JPEG declined by inlineImage): bubbles to outer onPaste.
    const jpg = new File(["jpg"], "scan.jpg", { type: "image/jpeg" });
    const declinedPaste = dispatchPaste(surface, [jpg]);
    expect(declinedPaste.defaultPrevented).toBe(false);
    expect(outerPaste).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledTimes(1);

    // Accepted paste: stops propagation so outer onPaste does NOT fire.
    const png2 = new File(["img2"], "second.png", { type: "image/png" });
    dispatchPaste(surface, [png2]);
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(2));
    expect(outerPaste).toHaveBeenCalledTimes(1);

    expect(declined).not.toHaveBeenCalled();
    dispatchDrop(surface, [pdf, png, jpg]);
    dispatchPaste(surface, [png2, pdf]);
    expect(declined.mock.calls).toEqual([[[pdf, jpg], "drop"], [[pdf], "paste"]]);
    expect(outerFiles).toHaveBeenCalledTimes(1);
    expect(outerPaste).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(4));
    expect(upload.mock.calls.map(([file]) => file)).toEqual([png, png2, png, png2]);

    // Picker with inlineImage returning false keeps Attach button's ordinary flow.
    rerender(
      <div onPaste={outerPaste}>
        <ControlledEditor
          format="markdown"
          initial="Body"
          uploadAttachment={upload}
          inlineImage={() => false}
        />
      </div>,
    );
    fireEvent.change(screen.getByLabelText("File attachment"), {
      target: { files: [pdf] },
    });
    await waitFor(() => expect(upload).toHaveBeenCalledWith(pdf));
  });

  it("handles failure, retry, remove and cancel with accurate upload counts", async () => {
    const attempt1 = deferred<RichTextAttachment>();
    const attempt2 = deferred<RichTextAttachment>();
    const cancelPending = deferred<RichTextAttachment>();
    let calls = 0;
    const upload = vi.fn((file: File) => {
      if (file.name === "cancel-me.png") return cancelPending.promise;
      calls += 1;
      return calls === 1 ? attempt1.promise : attempt2.promise;
    });
    const counts: RichTextUploadsState[] = [];
    const values: string[] = [];
    const errors: unknown[] = [];
    const handle = createRef<RichTextHandle>();

    render(
      <ControlledEditor
        format="html"
        initial=""
        editorRef={handle}
        uploadAttachment={upload}
        onUploadsChange={(state) => counts.push(state)}
        onAttachmentError={(err) => errors.push(err)}
        onChange={(v) => values.push(v)}
      />,
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });
    const file = new File(["img"], "chart.png", { type: "image/png" });

    // Start upload -> pending: 1, empty HTML stays "".
    dispatchPaste(surface, [file]);
    expect(await screen.findByText("Uploading chart.png…")).toBeInTheDocument();
    expect(counts.at(-1)).toEqual({ pending: 1, failed: 0 });
    expect(values).toEqual([]);

    // Fail upload -> failed: 1, error message shown with Retry and Remove, no preview <img>.
    await act(async () => {
      attempt1.reject(new Error("Storage offline"));
      try {
        await attempt1.promise;
      } catch {
        // expected
      }
    });
    expect(await screen.findByText("chart.png failed: Storage offline")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(surface.querySelector("img")).toBeNull();
    expect(counts.at(-1)).toEqual({ pending: 0, failed: 1 });
    expect(handle.current?.uploads()).toEqual({ pending: 0, failed: 1 });
    expect(errors).toHaveLength(1);

    // Click Retry -> back to pending: 1, failed: 0.
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Uploading chart.png…")).toBeInTheDocument();
    expect(counts.at(-1)).toEqual({ pending: 1, failed: 0 });

    // Resolve retry -> replaced by image, counts 0/0.
    await act(async () => {
      attempt2.resolve({
        kind: "image",
        url: "cid:chart@northstar.example",
        label: "Chart",
        id: "chart-1",
      });
      await attempt2.promise;
    });
    await waitFor(() =>
      expect(values.at(-1)).toBe('<p><img src="cid:chart@northstar.example" alt="Chart"></p>'),
    );
    expect(counts.at(-1)).toEqual({ pending: 0, failed: 0 });

    // Start another upload and Cancel it while pending.
    const second = new File(["img"], "cancel-me.png", { type: "image/png" });
    dispatchPaste(surface, [second]);
    expect(await screen.findByText("Uploading cancel-me.png…")).toBeInTheDocument();
    expect(counts.at(-1)).toEqual({ pending: 1, failed: 0 });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByText("Uploading cancel-me.png…")).toBeNull());
    expect(counts.at(-1)).toEqual({ pending: 0, failed: 0 });

    // Resolving the cancelled promise afterwards does nothing.
    await act(async () => {
      cancelPending.resolve({
        kind: "image",
        url: "cid:stale@northstar.example",
        label: "Stale",
      });
      await cancelPending.promise;
    });
    expect(values.at(-1)).not.toContain("stale");
  });

  it("removes a failed placeholder cleanly and rejects blob: URLs returned by the adapter", async () => {
    const counts: RichTextUploadsState[] = [];
    const values: string[] = [];
    render(
      <ControlledEditor
        format="html"
        initial="<p>Keep</p>"
        uploadAttachment={async () => ({
          kind: "image",
          url: "blob:https://northstar.example/leaked",
          label: "Leaked",
        })}
        onUploadsChange={(state) => counts.push(state)}
        onChange={(v) => values.push(v)}
      />,
    );
    const surface = await screen.findByRole("textbox", { name: "Document" });
    dispatchPaste(surface, [new File(["x"], "bad.png", { type: "image/png" })]);
    expect(await screen.findByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(counts.at(-1)).toEqual({ pending: 0, failed: 1 });
    expect(values).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Remove" })).toBeNull());
    expect(counts.at(-1)).toEqual({ pending: 0, failed: 0 });
    expect(values).toEqual([]);
  });

  it("reports deduplicated assets across insert, undo, redo, removal and reopen, without resurrecting finished uploads", async () => {
    const uploadA = deferred<RichTextAttachment>();
    const uploadADup = deferred<RichTextAttachment>();
    let n = 0;
    const assetLog: RichTextAsset[][] = [];
    const uploadLog: RichTextUploadsState[] = [];

    const { unmount } = render(
      <ControlledEditor
        format="html"
        initial="<p>Start</p>"
        uploadAttachment={() => (++n === 1 ? uploadA.promise : uploadADup.promise)}
        onAssetsChange={(assets) => assetLog.push(assets)}
        onUploadsChange={(state) => uploadLog.push(state)}
      />,
    );

    const surface = await screen.findByRole("textbox", { name: "Document" });
    const editor = lexicalEditor(surface);

    // Insert image A, then type while it is pending so undo has an intermediate history entry.
    dispatchPaste(surface, [new File(["a"], "a.png", { type: "image/png" })]);
    expect(await screen.findByText("Uploading a.png…")).toBeInTheDocument();

    act(() => {
      editor.update(() => $getRoot().selectEnd().insertText(" typed"), { discrete: true });
    });

    await act(async () => {
      uploadA.resolve({
        kind: "image",
        url: "cid:a@northstar.example",
        label: "A",
        id: "id-a",
      });
      await uploadA.promise;
    });

    await waitFor(() =>
      expect(assetLog.at(-1)).toEqual([{ src: "cid:a@northstar.example", id: "id-a" }]),
    );

    // Undo " typed": must NOT resurrect upload A as pending!
    act(() => {
      editor.dispatchCommand(UNDO_COMMAND, undefined);
    });
    expect(screen.queryByText("Uploading a.png…")).toBeNull();
    expect(uploadLog.at(-1)).toEqual({ pending: 0, failed: 0 });
    expect(assetLog.at(-1)).toEqual([{ src: "cid:a@northstar.example", id: "id-a" }]);

    // Undo image A itself -> assets becomes [].
    act(() => {
      editor.dispatchCommand(UNDO_COMMAND, undefined);
    });
    await waitFor(() => expect(assetLog.at(-1)).toEqual([]));
    expect(screen.queryByText("Uploading a.png…")).toBeNull();

    // Redo image A -> assets returns with id, still NOT pending.
    act(() => {
      editor.dispatchCommand(REDO_COMMAND, undefined);
    });
    await waitFor(() =>
      expect(assetLog.at(-1)).toEqual([{ src: "cid:a@northstar.example", id: "id-a" }]),
    );
    expect(screen.queryByText("Uploading a.png…")).toBeNull();

    // Insert a duplicate reference to the same src: deduplicated by src.
    dispatchPaste(surface, [new File(["a2"], "a-copy.png", { type: "image/png" })]);
    await act(async () => {
      uploadADup.resolve({
        kind: "image",
        url: "cid:a@northstar.example",
        label: "A copy",
        id: "id-a",
      });
      await uploadADup.promise;
    });
    await waitFor(() => expect(uploadLog.at(-1)).toEqual({ pending: 0, failed: 0 }));
    expect(assetLog.at(-1)).toEqual([{ src: "cid:a@northstar.example", id: "id-a" }]);

    // Reopen saved HTML: asset is reported by src with no id.
    unmount();
    const reopenedAssets: RichTextAsset[][] = [];
    render(
      <ControlledEditor
        format="html"
        initial='<p><img src="cid:a@northstar.example" alt="A"></p><blockquote type="cite"><img src="cid:quote@northstar.example" alt="Logo"></blockquote>'
        onAssetsChange={(assets) => reopenedAssets.push(assets)}
      />,
    );
    await screen.findByRole("textbox", { name: "Document" });
    await waitFor(() =>
      expect(reopenedAssets.at(-1)).toEqual([
        { src: "cid:a@northstar.example" },
        { src: "cid:quote@northstar.example" },
      ]),
    );
  });

  it.each(["disabled", "readOnly"] as const)(
    "ignores pasted and dropped images when %s",
    async (mode) => {
      const upload = vi.fn();
      render(
        <ControlledEditor
          format="html"
          initial="<p>Locked</p>"
          uploadAttachment={upload}
          {...{ [mode]: true }}
        />,
      );
      const surface = await screen.findByRole("textbox", { name: "Document" });
      const file = new File(["img"], "locked.png", { type: "image/png" });
      dispatchPaste(surface, [file]);
      dispatchDrop(surface, [file]);
      expect(upload).not.toHaveBeenCalled();
      expect(screen.queryByText(/Uploading/)).toBeNull();
    },
  );
});
