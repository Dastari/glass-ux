// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../tooltip/index.js";
import { createDataTableColumns } from "./columns.js";
import { DataTable } from "./data-table.js";
import { filters } from "./filters/index.js";
import type { DataTableProps, DataTableState } from "./types.js";

const dimensions = vi.hoisted(() => ({ width: 320, coarse: false }));
vi.mock("../../lib/use-element-size.js", () => ({
  useElementSize: () => ({ width: dimensions.width, height: 600 }),
}));
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() { return query === "(pointer: coarse)" && dimensions.coarse; },
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  dimensions.width = 320;
  dimensions.coarse = false;
});
afterAll(() => vi.unstubAllGlobals());

interface Site { id: string; name: string; region: string; devices: number; note: string }
const col = createDataTableColumns<Site>();
const columns = col.columns([
  col.accessor("name", { header: "Site", cardRole: "title", filter: filters.text({ field: "Name", nullable: false }) }),
  col.accessor("note", { header: "Note", priority: 3 }),
  col.accessor("region", { header: "Region", priority: 2, filter: filters.text({ field: "Region", nullable: false }) }),
  col.accessor("devices", { header: "Devices", priority: 2, align: "end" }),
]);
const rows: Site[] = [
  { id: "a", name: "Hillside", region: "North", devices: 12, note: "Loading bay" },
  { id: "b", name: "Harbour", region: "East", devices: 40, note: "Gate code" },
];
const FILTERS: DataTableState["filters"] = [
  { id: "name", value: { op: "contains", value: "H" } },
  { id: "region", value: { op: "contains", value: "t" } },
];

function Table(props: Partial<DataTableProps<Site>>) {
  return (
    <TooltipProvider>
      <DataTable<Site>
        id="phone-list"
        label="Sites"
        rows={rows}
        rowCount={2}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        noun={{ one: "site", other: "sites" }}
        toolbarMode="compact"
        {...props}
      />
    </TooltipProvider>
  );
}
const part = (container: HTMLElement, selector: string) =>
  container.querySelector<HTMLElement>(selector);

describe("cardVariant", () => {
  it("fills a plain row from roles and priorities, with the rest behind +N", () => {
    const { container } = render(<Table cardVariant="plain" />);
    const row = part(container, '.fa-dt-card[data-row-id="a"]')!;
    expect(row).not.toHaveClass("glass-control");
    expect(part(row, ".fa-dt-card-title")).toHaveTextContent("Hillside");
    expect(part(row, ".fa-dt-card-subtitle")).toHaveTextContent("RegionNorth");
    expect(part(row, ".fa-dt-card-status")).toHaveTextContent("Devices12");
    expect(row).not.toHaveTextContent("Loading bay");
    fireEvent.click(within(row).getByRole("button", { name: "Show 1 more fields for Hillside" }));
    expect(row).toHaveTextContent("Loading bay");
  });
  it("keeps tiles by default", () => {
    const { container } = render(<Table />);
    expect(container.querySelectorAll(".glass-control.fa-dt-card")).toHaveLength(2);
    expect(part(container, "[data-plain]")).toBeNull();
  });
  it("draws placeholders with the row's own slots", () => {
    const { container } = render(<Table cardVariant="plain" loading rows={[]} />);
    const row = part(container, ".fa-dt-skel-card")!;
    expect(row).toHaveAttribute("data-plain");
    expect(part(row, ".fa-dt-card-subtitle")).not.toBeNull();
    expect(part(row, ".fa-dt-card-status")).not.toBeNull();
    expect(row.querySelectorAll(".fa-dt-skel-action")).toHaveLength(1);
  });
  it("leaves the content to renderCard and stays in one column", () => {
    const { container } = render(
      <Table cardVariant="plain" cardMinWidth={10} renderCard={(site) => <b>{site.region}</b>} />,
    );
    expect(part(container, ".fa-dt-cards")).not.toHaveAttribute("data-grid");
    expect(part(container, '.fa-dt-card[data-plain] > .fa-dt-card-slot')).toHaveTextContent("North");
  });
  it("selects a row", () => {
    const { container } = render(<Table cardVariant="plain" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Hillside" }));
    expect(part(container, '.fa-dt-card[data-row-id="a"]')).toHaveAttribute("aria-selected", "true");
  });
});

describe("active filters", () => {
  function Stateful({ initial = FILTERS, large = false, spy, ...props }: {
    initial?: DataTableState["filters"];
    large?: boolean;
    spy?: (state: DataTableState) => void;
  } & Partial<DataTableProps<Site>>) {
    const [toggled, setToggled] = useState(large);
    const [state, setState] = useState<Partial<DataTableState>>({
      filters: initial,
      search: large ? "h" : "",
      pagination: { pageIndex: 2, pageSize: 1 },
    });
    return (
      <Table
        rowCount={9}
        state={state}
        onStateChange={(next) => { setState(next); spy?.(next); }}
        search={{ fields: ["name"] }}
        filterToggles={[{ id: "large", label: "Large", summary: "Large sites", checked: toggled, onCheckedChange: setToggled }]}
        {...props}
      />
    );
  }
  const line = () => within(screen.getByRole("list", { name: "Active filters" }));

  it("names each on a compact narrow table, and only counts them when wide or asked to", () => {
    const { rerender } = render(<Table state={{ filters: FILTERS }} />);
    expect(line().getByRole("button", { name: 'Edit filter: Site contains "H"' })).toBeVisible();
    rerender(<Table state={{ filters: FILTERS }} activeFilters="count" />);
    expect(screen.queryByRole("list", { name: "Active filters" })).toBeNull();
    dimensions.width = 900;
    rerender(<Table state={{ filters: FILTERS }} />);
    expect(screen.queryByRole("list", { name: "Active filters" })).toBeNull();
    rerender(<Table state={{ filters: FILTERS }} activeFilters="line" />);
    expect(line().getAllByRole("listitem")).toHaveLength(2);
  });

  it("includes the search and the toggles", () => {
    render(<Stateful initial={[]} large />);
    expect(line().getByRole("button", { name: "Edit search: h" })).toBeVisible();
    expect(line().getByRole("button", { name: "Remove filter: Large sites" })).toBeVisible();
  });

  it("removes one, returns to the first page and moves focus to the next chip, then Filters", async () => {
    const spy = vi.fn();
    render(<Stateful spy={spy} />);
    fireEvent.click(line().getByRole("button", { name: 'Remove filter: Site contains "H"' }));
    expect(spy.mock.lastCall?.[0]).toMatchObject({ filters: [{ id: "region" }], pagination: { pageIndex: 0 } });
    const last = line().getByRole("button", { name: 'Remove filter: Region contains "t"' });
    await waitFor(() => expect(last).toHaveFocus());
    fireEvent.click(last);
    await waitFor(() => expect(screen.getByRole("button", { name: "Table options" })).toHaveFocus());
  });

  it("returns to the first page when a toggle's chip is removed", async () => {
    const spy = vi.fn();
    render(<Stateful initial={[]} large spy={spy} />);
    await act(async () => fireEvent.click(line().getByRole("button", { name: "Remove filter: Large sites" })));
    expect(spy.mock.lastCall?.[0].pagination.pageIndex).toBe(0);
    expect(screen.queryByText("Large sites")).toBeNull();
  });
});

describe("phone toolbar", () => {
  it("draws Search and Filters as the settings button on touch only", () => {
    const names = ["Search sites", "Filters"];
    dimensions.width = 200;
    const variants = () => names.map((name) => screen.getByRole("button", { name }).dataset.variant);
    render(<Table toolbarMode="standard" search={{ fields: ["name"] }} />);
    expect(variants()).toEqual(["secondary", "secondary"]);
    cleanup();
    dimensions.coarse = true;
    render(<Table toolbarMode="standard" search={{ fields: ["name"] }} />);
    expect(variants()).toEqual(["ghost", "ghost"]);
  });
});

describe("compact card count", () => {
  const footer = (container: HTMLElement) => part(container, ".fa-dt-footer")!;
  it("shows it once and collapses the empty footer", () => {
    const { container } = render(<Table />);
    expect(screen.getAllByText("2 sites")).toHaveLength(1);
    expect(footer(container)).not.toBeVisible();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Hillside" }));
    expect(footer(container)).toBeVisible();
  });
  it("keeps the footer for a status or a pager, and the count elsewhere", () => {
    const { container, rerender } = render(<Table status="Synced" />);
    expect(footer(container)).toBeVisible();
    expect(screen.getAllByText("2 sites")).toHaveLength(1);
    rerender(<Table rowCount={90} />);
    expect(footer(container)).toBeVisible();
    expect(part(container, ".fa-dt-pager")).not.toBeNull();
    rerender(<Table view="table" />);
    expect(footer(container)).toHaveTextContent("2 sites");
  });
});
