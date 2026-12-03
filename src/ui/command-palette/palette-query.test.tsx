// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useMemo } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../tooltip/index.js";
import { CommandPanel, PaletteProvider, useCommandPalette, usePaletteCommands, usePaletteQuery, type PaletteCommand } from "./command-palette.js";

/* #44: hosts read the typed query, and server-matched commands skip local filtering. */

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});
afterAll(() => vi.unstubAllGlobals());

const noop = () => {};
const PEOPLE = [
  { id: "p1", name: "Mira Rowan", phone: "0412 555 019" },
  { id: "p2", name: "Ellis Park", phone: "0412 555 734" },
];

/** A host search: what the server would return for the query, by phone number. */
function PeopleSearch({ seen }: { seen: Array<{ query: string; open: boolean }> }) {
  const { query, open } = usePaletteQuery();
  seen.push({ query, open });
  const term = query.trim();
  const commands = useMemo<PaletteCommand[]>(
    () => (open && term ? PEOPLE.filter((person) => person.phone.replace(/\s/g, "").includes(term)) : []).map((person) => ({ id: person.id, label: person.name, group: "People", run: noop })),
    [open, term],
  );
  usePaletteCommands(commands, { matched: true });
  return null;
}

function Local() {
  usePaletteCommands(useMemo(() => [{ id: "settings", label: "Open settings", group: "Navigation", run: noop }], []));
  return null;
}

function Opener() {
  const palette = useCommandPalette();
  return (
    <button type="button" onClick={palette.open}>
      Open palette
    </button>
  );
}

function renderHost(seen: Array<{ query: string; open: boolean }>) {
  return render(
    <TooltipProvider>
      <PaletteProvider>
        <PeopleSearch seen={seen} />
        <Local />
        <Opener />
      </PaletteProvider>
    </TooltipProvider>,
  );
}

const field = () => screen.getByRole("combobox", { name: "Search commands" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);

describe("usePaletteQuery", () => {
  it("follows the field, and is empty and closed outside an open palette", async () => {
    const seen: Array<{ query: string; open: boolean }> = [];
    renderHost(seen);
    expect(seen.at(-1)).toEqual({ query: "", open: false });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Open palette" })));
    expect(seen.at(-1)).toEqual({ query: "", open: true });
    await act(async () => fireEvent.change(field(), { target: { value: "0412" } }));
    expect(seen.at(-1)).toEqual({ query: "0412", open: true });
    await act(async () => fireEvent.keyDown(field(), { key: "Escape" }));
    expect(seen.at(-1)).toEqual({ query: "", open: false });
  });

  it("is empty and closed without a provider", () => {
    const seen: Array<{ query: string; open: boolean }> = [];
    function Bare() {
      seen.push(usePaletteQuery());
      return null;
    }
    render(<Bare />);
    expect(seen.at(-1)).toEqual({ query: "", open: false });
  });
});

describe("Matched commands", () => {
  it("shows server matches whose labels do not match, and filters the local ones", async () => {
    renderHost([]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Open palette" })));
    await act(async () => fireEvent.change(field(), { target: { value: "0412555" } }));
    expect(options()).toEqual(["Mira Rowan", "Ellis Park"]);
    expect(screen.getByRole("group", { name: "People" })).toBeInTheDocument();
    await act(async () => fireEvent.change(field(), { target: { value: "set" } }));
    // No phone holds "set": the server returns nothing, and the local command still fuzzy-matches.
    expect(options()).toEqual(["Open settings"]);
  });

  it("keeps registration order, ranks the group by group order and highlights real matches", () => {
    const commands: PaletteCommand[] = [
      { id: "nav", label: "Ellis report", group: "Navigation", run: noop },
      { id: "p2", label: "Zara Ellis", group: "People", matched: true, run: noop },
      { id: "p1", label: "Ellis Park", group: "People", matched: true, run: noop },
      { id: "p3", label: "Noor Quinn", group: "People", matched: true, run: noop },
    ];
    render(
      <TooltipProvider>
        <CommandPanel commands={commands} onRun={noop} defaultQuery="ellis" groupOrder={["People", "*", "Navigation"]} />
      </TooltipProvider>,
    );
    expect(options()).toEqual(["Zara Ellis", "Ellis Park", "Noor Quinn", "Ellis report"]);
    const option = (name: string) => screen.getAllByRole("option").find((element) => element.textContent === name)!;
    expect(option("Ellis Park").querySelector("mark")?.textContent).toBe("Ellis");
    expect(option("Noor Quinn").querySelector("mark")).toBeNull();
    expect(within(screen.getByRole("group", { name: "People" })).getAllByRole("option")).toHaveLength(3);
  });

  it("reports the query to an in-page panel's host", async () => {
    const onQueryChange = vi.fn();
    render(
      <TooltipProvider>
        <CommandPanel commands={[]} onRun={noop} onQueryChange={onQueryChange} />
      </TooltipProvider>,
    );
    await act(async () => fireEvent.change(field(), { target: { value: "ab" } }));
    expect(onQueryChange).toHaveBeenLastCalledWith("ab");
  });
});
