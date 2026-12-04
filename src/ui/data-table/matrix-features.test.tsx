// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  buildColumnGroupSpans,
  computeGroupStartIds,
  partitionSettingsColumns,
  resolveSummaryRows,
  type DataTableColumnGroup,
  type DataTableFooterRow,
} from "./column-groups.js";
import { createDataTableColumns } from "./columns.js";
import { DataTable } from "./data-table.js";
import { TooltipProvider } from "../tooltip/index.js";

interface SkillRow {
  id: string;
  name: string;
  whiteCard: boolean;
  firstAid: boolean;
  payroll: boolean;
}

const ROWS: SkillRow[] = [
  { id: "1", name: "Avery", whiteCard: true, firstAid: true, payroll: false },
  { id: "2", name: "Jordan", whiteCard: true, firstAid: false, payroll: true },
];

const GROUPS: DataTableColumnGroup[] = [
  { id: "safety", label: "Safety" },
  { id: "finance", label: "Finance" },
];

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
  localStorage.clear();
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe("DataTable matrix helpers (#61, #62, #63)", () => {
  it("computes consecutive group spans without crossing pinned edges", () => {
    const col = createDataTableColumns<SkillRow>();
    const defs = col.columns([
      col.accessor("name", { header: "Name", pin: true, width: 12 }),
      col.accessor("whiteCard", { header: "White card", group: "safety", width: 4, priority: 1 }),
      col.accessor("firstAid", { header: "First aid", group: "safety", width: 4, priority: 1 }),
      col.accessor("payroll", { header: "Payroll", group: "finance", width: 4, priority: 1 }),
    ]);
    const infos = defs.map((d, idx) => ({
      id: (d.id ?? (d as { accessorKey?: string }).accessorKey) as string,
      key: (d.id ?? (d as { accessorKey?: string }).accessorKey) as string,
      meta: d.meta!,
      pinned: idx === 0,
      edge: idx === 0,
      groupStart: false,
      style: {},
    }));
    const starts = computeGroupStartIds(infos);
    expect([...starts]).toEqual(["payroll"]);
    for (const item of infos) item.groupStart = starts.has(item.id);

    const spans = buildColumnGroupSpans(infos, GROUPS, 0);
    expect(spans.map((s) => ({ groupId: s.groupId, label: s.label, span: s.span, colIndex: s.colIndex, groupStart: s.groupStart }))).toEqual([
      { groupId: null, label: "", span: 1, colIndex: 1, groupStart: false },
      { groupId: "safety", label: "Safety", span: 2, colIndex: 2, groupStart: false },
      { groupId: "finance", label: "Finance", span: 1, colIndex: 4, groupStart: true },
    ]);
  });

  it("partitions settings columns by columnGroups order and synthesizes column-level footers", () => {
    const partitioned = partitionSettingsColumns(
      [
        { id: "name", label: "Name", hideable: false },
        { id: "payroll", label: "Payroll", hideable: true, group: "finance" },
        { id: "whiteCard", label: "White card", hideable: true, group: "safety" },
      ],
      GROUPS,
    );
    expect(partitioned.ungrouped.map((c) => c.id)).toEqual(["name"]);
    expect(partitioned.grouped.map((g) => g.id)).toEqual(["safety", "finance"]);

    const rows = resolveSummaryRows(
      [
        { id: "name", key: "name", meta: { label: "Name", footer: "Totals" } as never, pinned: true, edge: true, style: {} },
        { id: "whiteCard", key: "whiteCard", meta: { label: "White card", footer: 12 } as never, pinned: false, edge: false, style: {} },
      ],
      undefined,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe("footer");
  });
});

describe("DataTable column groups, summary rows, and custom headers (#61, #62, #63)", () => {
  it("renders group header band, vertical group dividers, sticky summary rows, header icons and click actions", () => {
    const onHeaderClick = vi.fn();
    const col = createDataTableColumns<SkillRow>();
    const columns = col.columns([
      col.accessor("name", { header: "Name", pin: true, width: 10, priority: 1 }),
      col.accessor("whiteCard", {
        header: "White card",
        group: "safety",
        width: 4,
        priority: 1,
        headerIcon: <svg data-testid="shield-icon" />,
        headerDescription: "Card required",
        onHeaderClick,
      }),
      col.accessor("firstAid", {
        header: "First aid",
        group: "safety",
        width: 4,
        priority: 1,
        renderHeader: ({ header }) => <span data-testid="custom-first-aid">{header}</span>,
      }),
      col.accessor("payroll", {
        header: "Payroll",
        group: "finance",
        width: 4,
        priority: 1,
      }),
    ]);

    const footerRows: DataTableFooterRow[] = [
      { id: "ticked", label: "Ticked", cells: { name: "Ticked", whiteCard: 2, firstAid: 1, payroll: 1 } },
      { id: "cards", label: "Current card", cells: { name: "Current card", whiteCard: 1 } },
    ];

    render(
      <TooltipProvider>
        <DataTable
          id="matrix-unit"
          label="Skills"
          rows={ROWS}
          columns={columns}
          columnGroups={GROUPS}
          footerRows={footerRows}
          getRowId={(r) => r.id}
          selectable={false}
          height="auto"
        />
      </TooltipProvider>,
    );

    // #61: Group header band with aria-colspan & divider on Finance start.
    const safetyHeader = screen.getByRole("columnheader", { name: "Safety" });
    expect(safetyHeader.getAttribute("aria-colspan")).toBe("2");
    const financeHeader = screen.getByRole("columnheader", { name: "Finance" });
    expect(financeHeader.getAttribute("aria-colspan")).toBe("1");
    expect(financeHeader.hasAttribute("data-group-start")).toBe(true);

    // #62: Sticky summary rows with semantic rowheader cells.
    expect(screen.getByRole("rowheader", { name: "Ticked" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Current card" })).toBeTruthy();

    // #63: Header icon, custom renderHeader preserving canonical columnheader name, and clickable non-sortable header.
    expect(screen.getByTestId("shield-icon")).toBeTruthy();
    expect(screen.getByTestId("custom-first-aid")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "First aid" })).toBeTruthy();

    const whiteCardBtn = screen.getByRole("button", { name: "White card" });
    fireEvent.click(whiteCardBtn);
    expect(onHeaderClick).toHaveBeenCalledTimes(1);
    expect(onHeaderClick.mock.calls[0]![0]).toMatchObject({ id: "whiteCard", header: "White card", group: "safety" });
    // No nested buttons inside header triggers.
    expect(whiteCardBtn.querySelector("button, a")).toBeNull();
  });

  it("supports controlled hiddenColumns and group-level toggle with indeterminate state in Columns menu", () => {
    const col = createDataTableColumns<SkillRow>();
    const columns = col.columns([
      col.accessor("name", { header: "Name", pin: true, width: 10, priority: 1 }),
      col.accessor("whiteCard", { header: "White card", group: "safety", width: 4, priority: 1 }),
      col.accessor("firstAid", { header: "First aid", group: "safety", width: 4, priority: 1 }),
      col.accessor("payroll", { header: "Payroll", group: "finance", width: 4, priority: 1 }),
    ]);

    function ControlledHarness() {
      const [hidden, setHidden] = useState<string[]>(["firstAid"]);
      return (
        <TooltipProvider>
          <DataTable
            id="matrix-controlled-hidden"
            label="Skills"
            rows={ROWS}
            columns={columns}
            columnGroups={GROUPS}
            hiddenColumns={hidden}
            onHiddenColumnsChange={setHidden}
            getRowId={(r) => r.id}
            selectable={false}
            height="auto"
          />
        </TooltipProvider>
      );
    }

    render(<ControlledHarness />);
    // Only White card is visible initially (First aid is hidden), so Safety spans 1 column.
    expect(screen.getByRole("columnheader", { name: "Safety" }).getAttribute("aria-colspan")).toBe("1");

    // Open Columns menu: Safety toggle should be indeterminate (aria-checked="mixed").
    fireEvent.click(screen.getByRole("button", { name: "Columns and density" }));
    const safetyToggle = screen.getByRole("menuitemcheckbox", { name: /Safety/ });
    expect(safetyToggle.getAttribute("aria-checked")).toBe("mixed");

    // Clicking the mixed group toggle shows all columns in Safety.
    fireEvent.click(safetyToggle);
    expect(screen.getByRole("columnheader", { name: "Safety" }).getAttribute("aria-colspan")).toBe("2");

    // Clicking again hides all columns in Safety (Safety band disappears).
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /Safety/ }));
    expect(screen.queryByRole("columnheader", { name: "Safety" })).toBeNull();
  });
});
