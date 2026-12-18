// @vitest-environment jsdom
import { ButtonLink } from "../ui/button-link/index.js";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell.js";
import { Inspector } from "./inspector.js";
import { Rail } from "./rail.js";
import { SectionDrawer } from "./section-drawer.js";
import { SHELL_STORAGE_KEY } from "./shell-state.js";
import { InspectorToggle } from "./top-bar.js";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  // A wide desktop: the drawer and the inspector are docked and open.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: !query.includes("<"),
    addEventListener() {},
    removeEventListener() {},
  }));
});
beforeEach(() => localStorage.removeItem(SHELL_STORAGE_KEY));
afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

describe("AppShell boot script", () => {
  it("is in server HTML, which applies stored preferences before first paint", () => {
    expect(renderToString(<AppShell>Work</AppShell>)).toContain("<script");
  });

  it("is not rendered on the client, where React warns about it and never runs it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<AppShell>Work</AppShell>);
    expect(container.querySelector("script")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

function Shell({ railActive = true, focusRegions = false }: { railActive?: boolean; focusRegions?: boolean }) {
  return (
    <AppShell
      focusRegions={focusRegions}
      brand={<span>Brand</span>}
      rail={
        <Rail.Root aria-label="Sections">
          <Rail.Item icon={<span />} label="Projects" active={railActive} />
        </Rail.Root>
      }
      drawer={
        <SectionDrawer.Root aria-label="Project navigation">
          <SectionDrawer.Header title="Projects" />
        </SectionDrawer.Root>
      }
      topBar={<InspectorToggle />}
      inspector={
        <Inspector title="Details">
          <button type="button">Inside inspector</button>
        </Inspector>
      }
    >
      <p>Workspace</p>
    </AppShell>
  );
}

describe("collapsing a docked pane from inside it", () => {
  it("returns focus to the inspector toggle when the inspector is hidden", () => {
    render(<Shell />);
    // The pane's own close button (the top-bar toggle is also named "Hide inspector").
    const close = screen.getAllByRole("button", { name: "Hide inspector" }).find((button) => button.closest(".fa-shell-inspector"))!;
    act(() => close.focus());
    act(() => fireEvent.click(close));
    const toggle = document.querySelector<HTMLElement>(".fa-shell-topbar-inspector-toggle")!;
    expect(document.activeElement).toBe(toggle);
    expect(toggle).toHaveAccessibleName("Show inspector");
    expect(document.querySelector(".fa-shell-slot-inspector")).toHaveAttribute("inert");
  });

  it("returns focus to the current rail item when the section drawer collapses", () => {
    render(<Shell />);
    const collapse = screen.getByRole("button", { name: "Collapse section navigation" });
    act(() => collapse.focus());
    act(() => fireEvent.click(collapse));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Projects" }));
    expect(document.querySelector(".fa-shell-slot-drawer")).toHaveAttribute("inert");
  });

  it("falls back to the drawer handle when no rail item is current", () => {
    render(<Shell railActive={false} />);
    const collapse = screen.getByRole("button", { name: "Collapse section navigation" });
    act(() => collapse.focus());
    act(() => fireEvent.click(collapse));
    expect(document.activeElement).toBe(screen.getByRole("separator", { name: "Resize section navigation" }));
  });

  it("leaves focus alone when it is outside the pane", () => {
    render(<Shell />);
    const toggle = document.querySelector<HTMLElement>(".fa-shell-topbar-inspector-toggle")!;
    const outside = screen.getByRole("button", { name: "Projects" });
    act(() => outside.focus());
    act(() => fireEvent.click(toggle));
    expect(document.activeElement).toBe(outside);
  });
});

describe("a collapsed docked inspector", () => {
  it("puts its content away once it has slid out, keeping it, and shows it again on open", () => {
    vi.useFakeTimers();
    try {
      render(<Shell />);
      const content = screen.getByRole("button", { name: "Inside inspector" });
      const pane = content.closest("aside")!;
      act(() => fireEvent.click(pane.querySelector<HTMLElement>('[aria-label="Hide inspector"]')!));
      // Still shown while the pane slides out.
      expect(pane.querySelector(".fa-shell-inspector-body")).not.toHaveStyle({ display: "none" });
      act(() => fireEvent.transitionEnd(pane, { propertyName: "transform" }));
      expect(pane.querySelector(".fa-shell-inspector-body")).toHaveStyle({ display: "none" });
      // The same element: kept, not unmounted.
      expect(pane.contains(content)).toBe(true);
      act(() => fireEvent.click(screen.getByRole("button", { name: "Show inspector" })));
      expect(pane.querySelector(".fa-shell-inspector-body")).not.toHaveStyle({ display: "none" });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("inspectorDefault", () => {
  function DefaultClosed() {
    return (
      <AppShell
        inspectorDefault="closed"
        brand={null}
        rail={null}
        topBar={<InspectorToggle />}
        inspector={
          <Inspector title="Details">
            <button type="button">Inside inspector</button>
          </Inspector>
        }
      >
        <p>Workspace</p>
      </AppShell>
    );
  }
  const slot = () => document.querySelector(".fa-shell-slot-inspector");

  it("leaves the inspector open on a wide screen by default", () => {
    render(<Shell />);
    expect(slot()).not.toHaveAttribute("inert");
    expect(document.querySelector(".fa-shell")).not.toHaveAttribute("data-inspector-default");
  });

  it("starts closed on a wide screen with nothing stored, and says so to the first paint's CSS", () => {
    render(<DefaultClosed />);
    expect(slot()).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Show inspector" })).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector(".fa-shell")).toHaveAttribute("data-inspector-default", "closed");
    expect(renderToString(<DefaultClosed />)).toContain('data-inspector-default="closed"');
  });

  it("gives way to a stored choice of open", () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify({ inspector: "open" }));
    render(<DefaultClosed />);
    expect(slot()).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Hide inspector", pressed: true })).toBeInTheDocument();
  });

  it("stores the person's choice when they open it", () => {
    render(<DefaultClosed />);
    fireEvent.click(screen.getByRole("button", { name: "Show inspector" }));
    expect(JSON.parse(localStorage.getItem(SHELL_STORAGE_KEY)!).inspector).toBe("open");
    expect(slot()).not.toHaveAttribute("inert");
  });
});

describe("Inspector closeName", () => {
  function Named({ closeName }: { closeName?: string }) {
    return (
      <AppShell
        brand={null}
        rail={null}
        topBar={null}
        inspector={
          <Inspector title="Details" closeName={closeName}>
            <p>Body</p>
          </Inspector>
        }
      >
        <p>Workspace</p>
      </AppShell>
    );
  }

  it("keeps Hide inspector when it is not given", () => {
    render(<Named />);
    expect(screen.getByRole("button", { name: "Hide inspector" })).toBeInTheDocument();
  });

  it("names the docked pane's close button", () => {
    render(<Named closeName="Meridian Assistant" />);
    expect(screen.getByRole("button", { name: "Close Meridian Assistant" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hide inspector" })).toBeNull();
  });

  describe("as a sheet", () => {
    const openSheet = () =>
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Show inspector" }));
      });
    function InSheet({ closeName }: { closeName?: string }) {
      return (
        <AppShell
          brand={null}
          rail={null}
          topBar={<InspectorToggle />}
          inspector={
            <Inspector title="Details" closeName={closeName}>
              <p>Body</p>
            </Inspector>
          }
        >
          <p>Workspace</p>
        </AppShell>
      );
    }
    beforeEach(() => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("<"),
        addEventListener() {},
        removeEventListener() {},
      }));
    });
    afterEach(() => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: !query.includes("<"),
        addEventListener() {},
        removeEventListener() {},
      }));
    });

    it("keeps Close when it is not given", async () => {
      render(<InSheet />);
      openSheet();
      const dialog = await screen.findByRole("dialog", { name: "Details" });
      expect(within(dialog).getByRole("button", { name: "Close" })).toBeInTheDocument();
    });

    it("names the sheet's close button too", async () => {
      render(<InSheet closeName="Meridian Assistant" />);
      openSheet();
      const dialog = await screen.findByRole("dialog", { name: "Details" });
      expect(within(dialog).getByRole("button", { name: "Close Meridian Assistant" })).toBeInTheDocument();
    });
  });
});

describe("the section drawer on Sidebar's state", () => {
  const stored = () => localStorage.getItem(SHELL_STORAGE_KEY);

  it("toggles with one Ctrl+B listener, kept in the shell preferences, but not in rich text", () => {
    render(
      <>
        <Shell />
        <div contentEditable suppressContentEditableWarning data-testid="editor">
          Text
        </div>
      </>,
    );
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(stored()).toBe(JSON.stringify({ drawer: "closed", drawerWidth: null, inspector: null, collapsed: {} }));
    expect(document.documentElement.dataset.shellDrawer).toBe("closed");
    expect(document.querySelector(".fa-shell-slot-drawer")).toHaveAttribute("inert");
    fireEvent.keyDown(screen.getByTestId("editor"), { key: "b", ctrlKey: true });
    expect(document.querySelector(".fa-shell-slot-drawer")).toHaveAttribute("inert");
    fireEvent.keyDown(document.body, { key: "b", ctrlKey: true });
    expect(document.querySelector(".fa-shell-slot-drawer")).not.toHaveAttribute("inert");
    expect(document.documentElement.dataset.shellDrawer).toBeUndefined();
  });

  it("resizes from the handle's keys within 14–28rem, and Enter collapses", () => {
    render(<Shell />);
    const handle = screen.getByRole("separator", { name: "Resize section navigation" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(JSON.parse(stored()!).drawerWidth).toBe(17.5);
    fireEvent.keyDown(handle, { key: "ArrowLeft", shiftKey: true });
    expect(JSON.parse(stored()!).drawerWidth).toBe(14);
    fireEvent.keyDown(handle, { key: "End" });
    expect(JSON.parse(stored()!).drawerWidth).toBe(28);
    expect(handle).toHaveAttribute("aria-valuenow", "28");
    expect(document.documentElement.style.getPropertyValue("--shell-drawer")).toBe("28rem");
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(JSON.parse(stored()!)).toMatchObject({ drawer: "closed", drawerWidth: 28 });
    expect(handle).toHaveAttribute("aria-valuenow", "0");
  });

  it("remembers a collapsed group under its id in the shell preferences", () => {
    render(
      <AppShell
        brand={null}
        rail={null}
        topBar={null}
        drawer={
          <SectionDrawer.Root aria-label="Project navigation">
            <SectionDrawer.Body>
              <SectionDrawer.Group id="projects.recent" title="Recent" count={2}>
                <SectionDrawer.List>
                  <SectionDrawer.Item label="Atlas" count={1204} detail="Avery Chen" />
                </SectionDrawer.List>
              </SectionDrawer.Group>
            </SectionDrawer.Body>
          </SectionDrawer.Root>
        }
      >
        <p>Workspace</p>
      </AppShell>,
    );
    const item = screen.getByRole("button", { name: /Atlas/ });
    // The count is part of the row's name, in locale digits; the detail sits under the label.
    expect(item).toHaveTextContent("AtlasAvery Chen1,204");
    expect(item).toHaveAttribute("data-detail");
    const trigger = screen.getByRole("button", { name: /^Recent/ });
    expect(screen.getByRole("group", { name: /^Recent/ })).toContainElement(item);
    fireEvent.click(trigger);
    expect(JSON.parse(stored()!).collapsed).toEqual({ "projects.recent": true });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

describe("focus regions", () => {
  it("adds nothing to the slots unless asked", () => {
    const { container } = render(<Shell />);
    expect(container.querySelector("[data-focus-region]")).toBeNull();
  });

  it("marks the slots and moves between them with F6, skipping a hidden inspector", () => {
    render(<Shell focusRegions />);
    const inside = screen.getByRole("button", { name: "Inside inspector" });
    inside.focus();
    expect(fireEvent.keyDown(inside, { key: "F6" })).toBe(false);
    const after = document.activeElement as HTMLElement;
    expect(after).not.toBe(inside);
    expect(after.closest("[data-focus-region]")).not.toBeNull();
  });
});

describe("primary view transition marker (#56)", () => {
  it("marks the primary view only for the duration of document.startViewTransition and restores on unmount", async () => {
    let finish!: () => void;
    const seenBeforeUpdate: boolean[] = [];
    const doc = document as Document & {
      startViewTransition?: unknown;
    };
    const original = vi.fn((cb?: () => unknown) => {
      const view = document.querySelector(".fa-window-view");
      seenBeforeUpdate.push(view?.hasAttribute("data-view-transition") ?? false);
      cb?.();
      return {
        finished: new Promise<void>((resolve) => {
          finish = resolve;
        }),
      };
    });
    doc.startViewTransition = original;
    try {
      const { unmount } = render(
        <AppShell brand={null} rail={null} topBar={null}>
          <div className="fa-window" data-primary="">
            <div className="fa-window-view">View</div>
          </div>
        </AppShell>,
      );
      const view = document.querySelector(".fa-window-view")!;
      expect(view).not.toHaveAttribute("data-view-transition");

      const transition = (doc.startViewTransition as (cb?: () => unknown) => { finished: Promise<void> })(() => {});
      expect(original).toHaveBeenCalledTimes(1);
      expect(seenBeforeUpdate).toEqual([true]);
      expect(view).toHaveAttribute("data-view-transition");

      finish();
      await transition.finished;
      await Promise.resolve();
      expect(view).not.toHaveAttribute("data-view-transition");

      unmount();
      expect(doc.startViewTransition).toBe(original);
    } finally {
      delete doc.startViewTransition;
    }
  });
});

describe("drawerSurface='canvas' on AppShell and SectionDrawer.Root", () => {
  it("inherits canvas surface from AppShell, omits glass-panel and keeps collapse/focus behaviour", () => {
    render(
      <AppShell
        drawerSurface="canvas"
        brand={<span>Brand</span>}
        rail={
          <Rail.Root aria-label="Sections">
            <Rail.Item icon={<span />} label="Projects" active />
          </Rail.Root>
        }
        drawer={
          <SectionDrawer.Root aria-label="Project navigation">
            <SectionDrawer.Header title="Projects" />
          </SectionDrawer.Root>
        }
        topBar={<span>Top</span>}
      >
        <p>Workspace</p>
      </AppShell>,
    );

    const shell = document.querySelector(".fa-shell")!;
    const drawer = screen.getByRole("navigation", { name: "Project navigation" });
    expect(shell).toHaveAttribute("data-drawer-surface", "canvas");
    expect(drawer).toHaveAttribute("data-surface", "canvas");
    expect(drawer).not.toHaveClass("glass-panel");

    // Collapse still works and returns focus to the active rail item.
    const collapse = screen.getByRole("button", { name: "Collapse section navigation" });
    act(() => collapse.focus());
    act(() => fireEvent.click(collapse));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Projects" }));
    expect(document.querySelector(".fa-shell-slot-drawer")).toHaveAttribute("inert");
  });

  it("allows per-drawer surface override and standalone SectionDrawer.Root surface='canvas'", () => {
    const { rerender } = render(
      <AppShell
        drawerSurface="canvas"
        brand={<span>Brand</span>}
        rail={<Rail.Root aria-label="Sections" />}
        drawer={
          <SectionDrawer.Root surface="surface" aria-label="Framed drawer">
            <SectionDrawer.Header title="Framed" />
          </SectionDrawer.Root>
        }
        topBar={<span>Top</span>}
      >
        <p>Workspace</p>
      </AppShell>,
    );

    const framed = screen.getByRole("navigation", { name: "Framed drawer" });
    expect(framed).toHaveClass("glass-panel");
    expect(framed).not.toHaveAttribute("data-surface");

    rerender(
      <SectionDrawer.Root surface="canvas" aria-label="Standalone canvas drawer">
        <SectionDrawer.Header title="Standalone" />
      </SectionDrawer.Root>,
    );

    const standalone = screen.getByRole("navigation", { name: "Standalone canvas drawer" });
    expect(standalone).not.toHaveClass("glass-panel");
    expect(standalone).toHaveAttribute("data-surface", "canvas");
  });
});

it("keeps back navigation outside the heading and gives drawer rows one ScrollArea viewport", () => {
  render(
    <SectionDrawer.Root aria-label="Records navigation">
      <SectionDrawer.Header icon={<span>R</span>} back={<ButtonLink href="/records" icon={<svg />} aria-label="Back" />} title="Records" />
      <SectionDrawer.Body scroll="area" edges="fade">
        <SectionDrawer.List><SectionDrawer.Item label="One" /></SectionDrawer.List>
      </SectionDrawer.Body>
    </SectionDrawer.Root>,
  );
  const heading = screen.getByRole("heading", { name: "Records" });
  const back = screen.getByRole("link", { name: "Back" });
  expect(heading.contains(back)).toBe(false);
  expect(back.hasAttribute("data-icon-only")).toBe(true);
  const row = screen.getByText("One");
  expect(row.closest(".fa-scroll-viewport")?.parentElement?.dataset.edges).toBe("fade");
  expect(document.querySelectorAll("[data-scroll-container]")).toHaveLength(1);
});
