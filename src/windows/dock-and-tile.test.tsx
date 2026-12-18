// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { KeymapProvider } from "../ui/keymap/index.js";
import { TooltipProvider } from "../ui/tooltip/index.js";
import { dockEdgeTarget, maxTileColumns } from "./geometry.js";
import { WindowManagerProvider } from "./react.js";
import { registerWindowKind } from "./registry.js";
import { createWindowManager } from "./store.js";
import { PRIMARY_WINDOW_ID } from "./types.js";
import { WORKSPACE_SHORTCUT_IDS, Workspace } from "./workspace.js";

const Icon = Object.assign(() => null, { iconName: "dock-test" });

registerWindowKind({
  kind: "dock-test",
  title: (params) => `Panel ${String(params.n ?? 1)}`,
  icon: Icon,
  load: async () => ({ default: () => <p>Body</p> }),
});

const STAGE = { left: 0, top: 0, width: 1200, height: 800 };
const DOCK = { left: 500, top: 720, width: 160, height: 48 };
const FRAME = { left: 100, top: 50, width: 400, height: 300 };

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
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const box = this.classList.contains("fa-wm-workspace-stage")
      ? STAGE
      : this.classList.contains("fa-wm-dock")
        ? DOCK
        : this.hasAttribute("data-window-id")
          ? FRAME
          : { left: 0, top: 0, width: 0, height: 0 };
    return {
      ...box,
      x: box.left,
      y: box.top,
      right: box.left + box.width,
      bottom: box.top + box.height,
      toJSON: () => box,
    } as DOMRect;
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Window Manager dock placement, floating dock, and re-tiling", () => {
  it("computes dock edge targets and respects explicit maxColumns", () => {
    expect(dockEdgeTarget(10, 400, 1200, 800, 32)).toBe("left");
    expect(dockEdgeTarget(1190, 400, 1200, 800, 32)).toBe("right");
    expect(dockEdgeTarget(600, 12, 1200, 800, 32)).toBe("top");
    expect(dockEdgeTarget(600, 790, 1200, 800, 32)).toBe("bottom");
    expect(dockEdgeTarget(600, 400, 1200, 800, 32)).toBeNull();

    // Explicit maxColumns=3 allows 3 columns on a 1920px viewport when the stage fits 3 columns.
    expect(maxTileColumns(1920, 1200, 352, 16)).toBe(2);
    expect(maxTileColumns(1920, 1200, 352, 16, 3)).toBe(3);
    expect(maxTileColumns(1920, 600, 352, 16, 3)).toBe(1);
  });

  it("reserves dock space when dockReserveSpace is true even with no windows open", () => {
    const manager = createWindowManager({ storageKey: null, channelName: null });
    const { rerender } = render(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" dockPosition="left" />
        </WindowManagerProvider>
      </TooltipProvider>,
    );
    expect(document.querySelector(".fa-wm-dock")).toBeNull();

    rerender(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" dockPosition="left" dockReserveSpace />
        </WindowManagerProvider>
      </TooltipProvider>,
    );
    const dock = document.querySelector<HTMLElement>(".fa-wm-dock");
    expect(dock).not.toBeNull();
    expect(dock?.dataset.position).toBe("left");
    expect(dock?.dataset.orientation).toBe("vertical");
    expect(dock?.hasAttribute("data-empty")).toBe(true);
  });

  it("renders floating dock inside the stage with a keyboard-movable handle", () => {
    const manager = createWindowManager({ storageKey: null, channelName: null });
    manager.open({ kind: "dock-test", params: { n: 1 }, layout: "floating" });
    render(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" defaultDockPosition="floating" />
        </WindowManagerProvider>
      </TooltipProvider>,
    );
    const stage = document.querySelector<HTMLElement>(".fa-wm-workspace-stage")!;
    const dock = stage.querySelector<HTMLElement>(".fa-wm-dock");
    expect(dock).not.toBeNull();
    expect(dock?.dataset.position).toBe("floating");

    const handle = screen.getByRole("button", { name: "Move dock" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(dock?.hasAttribute("data-placed")).toBe(true);
    expect(dock?.style.getPropertyValue("--_dx")).toBe("516");
    expect(dock?.style.getPropertyValue("--_dy")).toBe("720");
  });

  it("persists uncontrolled dock position and floating coordinates beside storageKey", () => {
    const key = "test.wm.dock.persist";
    const first = createWindowManager({ storageKey: key, channelName: null });
    first.open({ kind: "dock-test", params: { n: 1 }, layout: "floating" });
    const { unmount } = render(
      <TooltipProvider>
        <WindowManagerProvider manager={first}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" defaultDockPosition="floating" />
        </WindowManagerProvider>
      </TooltipProvider>,
    );
    const handle = screen.getByRole("button", { name: "Move dock" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    unmount();

    const second = createWindowManager({ storageKey: key, channelName: null });
    second.open({ kind: "dock-test", params: { n: 1 }, layout: "floating" });
    render(
      <TooltipProvider>
        <WindowManagerProvider manager={second}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" />
        </WindowManagerProvider>
      </TooltipProvider>,
    );
    const dock = document.querySelector<HTMLElement>(".fa-wm-dock")!;
    expect(dock.dataset.position).toBe("floating");
    expect(dock.style.getPropertyValue("--_dx")).toBe("484");
  });

  it("re-tiles a floating window via the title-bar tile button and Ctrl+Alt+T shortcut", () => {
    const manager = createWindowManager({ storageKey: null, channelName: null });
    const id = manager.open({ kind: "dock-test", params: { n: 1 }, layout: "floating" });
    manager.focus(id);
    render(
      <TooltipProvider>
        <KeymapProvider>
          <WindowManagerProvider manager={manager}>
            <Workspace primary={<p>Home</p>} primaryLabel="Home" />
          </WindowManagerProvider>
        </KeymapProvider>
      </TooltipProvider>,
    );

    const tileButton = screen.getByRole("button", { name: "Tile beside the page Panel 1" });
    fireEvent.click(tileButton);
    expect(manager.get(id)?.layout).toBe("tiled");

    const floatButton = screen.getByRole("button", { name: "Float Panel 1" });
    fireEvent.click(floatButton);
    expect(manager.get(id)?.layout).toBe("floating");

    // Keyboard shortcut Ctrl+Alt+T toggles back to tiled.
    fireEvent.keyDown(document.body, { key: "t", ctrlKey: true, altKey: true });
    expect(manager.get(id)?.layout).toBe("tiled");
  });

  it("cycles focus across primary and open windows via window.next and window.previous", () => {
    const manager = createWindowManager({ storageKey: null, channelName: null });
    const a = manager.open({ kind: "dock-test", params: { n: 1 }, layout: "floating" });
    const b = manager.open({ kind: "dock-test", params: { n: 2 }, layout: "floating" });
    manager.focus(PRIMARY_WINDOW_ID);
    render(
      <TooltipProvider>
        <KeymapProvider>
          <WindowManagerProvider manager={manager}>
            <Workspace primary={<p>Home</p>} primaryLabel="Home" />
          </WindowManagerProvider>
        </KeymapProvider>
      </TooltipProvider>,
    );

    expect(WORKSPACE_SHORTCUT_IDS.nextWindow).toBe("window.next");
    expect(WORKSPACE_SHORTCUT_IDS.previousWindow).toBe("window.previous");
    fireEvent.keyDown(document.body, { key: "]", ctrlKey: true, altKey: true });
    expect(manager.getState().focusedId).toBe(a);
    fireEvent.keyDown(document.body, { key: "]", ctrlKey: true, altKey: true });
    expect(manager.getState().focusedId).toBe(b);
    fireEvent.keyDown(document.body, { key: "[", ctrlKey: true, altKey: true });
    expect(manager.getState().focusedId).toBe(a);
  });

  it("restores a tiled or snapped window when cancelling keyboard Move with Escape", async () => {
    const manager = createWindowManager({ storageKey: null, channelName: null });
    const id = manager.open({ kind: "dock-test", params: { n: 1 }, layout: "tiled" });
    manager.focus(id);
    render(
      <TooltipProvider>
        <WindowManagerProvider manager={manager}>
          <Workspace primary={<p>Home</p>} primaryLabel="Home" />
        </WindowManagerProvider>
      </TooltipProvider>,
    );

    const closeBtn = screen.getByRole("button", { name: "Close Panel 1" });
    closeBtn.focus();
    await act(async () => {
      fireEvent.keyDown(closeBtn, { key: "F10", shiftKey: true });
    });
    const moveItem = await screen.findByRole("menuitem", { name: "Move" });
    await act(async () => {
      fireEvent.click(moveItem);
    });
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "ArrowRight" });
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    });
    expect(manager.get(id)?.layout).toBe("tiled");
    expect(manager.get(id)?.snap).toBeNull();
  });
});

it("keeps arrangement independent of dock position and restores the preferred layout", async () => {
  const key = "test.workspace.layout";
  const manager = createWindowManager({ storageKey: key, channelName: null });
  manager.open({ kind: "dock-test", params: { n: 1 }, layout: "tiled" });
  manager.open({ kind: "dock-test", params: { n: 2 }, layout: "tiled" });
  const content = (
    <TooltipProvider>
      <WindowManagerProvider manager={manager}>
        <Workspace primary={<p>Home</p>} primaryLabel="Home" reservePrimary={false} dockPosition="top" />
      </WindowManagerProvider>
    </TooltipProvider>
  );
  const view = render(content);
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Arrange windows" }));
  open();
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Stacked" }));
  expect(JSON.parse(localStorage.getItem(key + ":tiles")!).layout).toBe("stacked");
  expect(document.querySelector<HTMLElement>(".fa-wm-dock")?.dataset.position).toBe("top");
  view.unmount();
  render(content);
  open();
  expect((await screen.findByRole("menuitemradio", { name: "Stacked" })).getAttribute("aria-checked")).toBe("true");
  localStorage.removeItem(key + ":tiles");
});
