// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { Button } from "../button/index.js";
import { configureShortcuts } from "../kbd/index.js";
import { KeymapProvider, useShortcutCommands } from "../keymap/index.js";
import { TooltipProvider } from "../tooltip/index.js";
import {
  CommandPanel,
  DEFAULT_PALETTE_GROUP_ORDER,
  PaletteProvider,
  useCommandPalette,
  usePaletteCommands,
  type PaletteCommand,
} from "./command-palette.js";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
afterAll(() => vi.unstubAllGlobals());

function Commands({ run }: { run: () => void }) {
  usePaletteCommands([
    {
      id: "save",
      label: "Save document",
      group: "Actions",
      shortcut: "mod+s",
      run,
    },
  ]);
  return null;
}

function Host({ run }: { run: () => void }) {
  return (
    <TooltipProvider>
      <PaletteProvider>
        <Commands run={run} />
        <Button disabledReason="Saving is unavailable" onClick={run}>
          Save
        </Button>
        <input
          aria-label="Document"
          onKeyDown={(event) => event.preventDefault()}
        />
      </PaletteProvider>
    </TooltipProvider>
  );
}

describe("global command palette shortcut", () => {
  for (const platform of ["Win32", "MacIntel"]) {
    it(`opens from a focusable disabled button on ${platform} without activating it`, async () => {
      vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
      const run = vi.fn();
      render(<Host run={run} />);
      const save = screen.getByRole("button", { name: "Save", exact: true });
      save.focus();
      expect(save).toHaveFocus();
      fireEvent.keyDown(save, { key: "Enter" });
      fireEvent.keyDown(save, { key: " " });
      fireEvent.keyUp(save, { key: " " });
      fireEvent.click(save);
      expect(run).not.toHaveBeenCalled();
      fireEvent.keyDown(save, {
        key: "k",
        ctrlKey: platform === "Win32",
        metaKey: platform === "MacIntel",
      });
      expect(
        await screen.findByRole("dialog", { name: "Command palette" }),
      ).toBeVisible();
      expect(run).not.toHaveBeenCalled();
      expect(save).toHaveAttribute("aria-disabled", "true");
    });
  }

  it("respects prevented shortcuts from an ordinary editable control", () => {
    const run = vi.fn();
    render(<Host run={run} />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Document" }), {
      key: "k",
      ctrlKey: true,
    });
    expect(
      screen.queryByRole("dialog", { name: "Command palette" }),
    ).toBeNull();
    expect(run).not.toHaveBeenCalled();
  });

  it("does not bypass disabled key handling for another registered action or key repeats", () => {
    const run = vi.fn();
    render(<Host run={run} />);
    const save = screen.getByRole("button", { name: "Save", exact: true });
    fireEvent.keyDown(save, { key: "s", ctrlKey: true });
    fireEvent.keyDown(save, { key: "k", ctrlKey: true, repeat: true });
    expect(
      screen.queryByRole("dialog", { name: "Command palette" }),
    ).toBeNull();
    expect(run).not.toHaveBeenCalled();
  });
});

describe("single-character command shortcuts", () => {
  function Plain({ run, modified }: { run: () => void; modified: () => void }) {
    usePaletteCommands([
      { id: "new", label: "New ticket", group: "Actions", shortcut: "c", run },
      { id: "save", label: "Save", group: "Actions", shortcut: "mod+s", run: modified },
    ]);
    return null;
  }
  const host = (run: () => void, modified: () => void) => (
    <TooltipProvider>
      <PaletteProvider>
        <Plain run={run} modified={modified} />
        <button type="button">Page</button>
      </PaletteProvider>
    </TooltipProvider>
  );
  afterEach(() => configureShortcuts({ characterKeys: true }));

  it("run by default and stop when the application switches them off, leaving modifier shortcuts", () => {
    const run = vi.fn();
    const modified = vi.fn();
    render(host(run, modified));
    const page = screen.getByRole("button", { name: "Page" });
    fireEvent.keyDown(page, { key: "c" });
    expect(run).toHaveBeenCalledTimes(1);
    configureShortcuts({ characterKeys: false });
    fireEvent.keyDown(page, { key: "c" });
    expect(run).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(page, { key: "s", ctrlKey: true });
    expect(modified).toHaveBeenCalledTimes(1);
    configureShortcuts({ characterKeys: true });
    fireEvent.keyDown(page, { key: "c" });
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe("command panel group order", () => {
  const command = (id: string, group: string): PaletteCommand => ({
    id,
    label: id,
    group,
    run: () => undefined,
  });
  const commands = [
    command("go-home", "Navigation"),
    command("new-item", "Actions"),
    command("alpha", "Projects"),
    command("beta", "Endpoints"),
  ];
  const labels = () =>
    [...document.querySelectorAll(".fa-palette-group .fa-popup-group-label")].map(
      (node) => node.textContent,
    );

  it("places host groups in registration order before the generic groups", () => {
    expect(DEFAULT_PALETTE_GROUP_ORDER).toEqual(["Recent", "*", "Actions", "Navigation"]);
    render(<CommandPanel commands={commands} onRun={() => undefined} />);
    expect(labels()).toEqual(["Projects", "Endpoints", "Actions", "Navigation"]);
  });

  it("accepts a host group order", () => {
    render(
      <CommandPanel
        commands={commands}
        onRun={() => undefined}
        groupOrder={[...DEFAULT_PALETTE_GROUP_ORDER, "Endpoints"]}
      />,
    );
    expect(labels()).toEqual(["Projects", "Actions", "Navigation", "Endpoints"]);
  });
});

describe("rich meta after a command's label", () => {
  const job: PaletteCommand = {
    id: "job-14",
    label: "JS-000014 August service",
    group: "Jobs",
    detail: "Harbour Freight",
    meta: <span data-testid="meta">Harbour Freight chip</span>,
    run: () => undefined,
  };

  it("shows the meta in place of the detail", () => {
    render(<CommandPanel commands={[job]} onRun={() => undefined} />);
    expect(screen.getByTestId("meta").closest(".fa-palette-meta")).not.toBeNull();
    expect(document.querySelector(".fa-palette-detail")).toBeNull();
  });

  it("is still found by the detail's words, and a click on it runs the command", () => {
    const onRun = vi.fn();
    render(<CommandPanel commands={[job, { id: "other", label: "Other", group: "Jobs", run: () => undefined }]} onRun={onRun} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "harbour" } });
    expect(screen.getByTestId("meta")).toBeTruthy();
    expect(screen.queryByText("Other")).toBeNull();
    fireEvent.click(screen.getByTestId("meta"));
    expect(onRun).toHaveBeenCalledWith(job);
  });

  it("gives way to the disabled reason", () => {
    render(<CommandPanel commands={[{ ...job, disabledReason: "Archived" }]} onRun={() => undefined} />);
    expect(screen.queryByTestId("meta")).toBeNull();
    expect(screen.getByText("Archived")).toBeTruthy();
  });
});

describe("PaletteProvider keymap integration (#57)", () => {
  function RegisteredPalette({ id }: { id: string }) {
    const { toggle } = useCommandPalette();
    useShortcutCommands([{ id, label: "Command palette", keys: "mod+k", run: toggle }]);
    return <button type="button">Page</button>;
  }

  it("defers to KeymapProvider when keymapId is registered and rebound away from mod+k", () => {
    render(
      <TooltipProvider>
        <KeymapProvider keymap={{ "app.palette": ["mod+p"] }}>
          <PaletteProvider keymapId="app.palette">
            <RegisteredPalette id="app.palette" />
          </PaletteProvider>
        </KeymapProvider>
      </TooltipProvider>,
    );
    const page = screen.getByRole("button", { name: "Page" });
    fireEvent.keyDown(page, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.keyDown(page, { key: "p", ctrlKey: true });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("respects an unbound keymap entry even before the command is registered", () => {
    render(
      <TooltipProvider>
        <KeymapProvider keymap={{ "app.palette": [] }}>
          <PaletteProvider keymapId="app.palette">
            <button type="button">Page</button>
          </PaletteProvider>
        </KeymapProvider>
      </TooltipProvider>,
    );
    const page = screen.getByRole("button", { name: "Page" });
    fireEvent.keyDown(page, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("disables the built-in listener when shortcut={false}", () => {
    render(
      <TooltipProvider>
        <PaletteProvider shortcut={false}>
          <button type="button">Page</button>
        </PaletteProvider>
      </TooltipProvider>,
    );
    const page = screen.getByRole("button", { name: "Page" });
    fireEvent.keyDown(page, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
