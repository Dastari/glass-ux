import { memo, type ReactNode, type Ref } from "react";
import type { DataTableFooterContext, DataTableFooterRow } from "./column-groups.js";
import type { ColumnInfo } from "./row.js";
import { useDataTableMessages } from "./use-messages.js";

export interface DataTableSummaryProps {
  /** Ref attached to the summary scroll container for horizontal scroll sync. */
  summaryRef?: Ref<HTMLDivElement>;
  /** Visible columns in display order. */
  columns: readonly ColumnInfo[];
  /** Resolved summary rows to render at the foot of the grid. */
  rows: readonly DataTableFooterRow[];
  /** Leading chrome columns present on body rows. */
  reorderable?: boolean;
  selectable: boolean;
  /** 1-based ARIA row index of the first summary row. */
  startRowIndex: number;
}

function resolveFooterCell(
  row: DataTableFooterRow,
  column: ColumnInfo,
  isFirstColumn: boolean,
): ReactNode {
  const ctx: DataTableFooterContext = {
    id: column.id,
    header: column.meta.label,
    group: column.meta.group,
    rowId: row.id,
  };
  if (typeof row.cells === "function") {
    const rendered = row.cells(ctx);
    if (rendered !== undefined && rendered !== null) return rendered;
    return isFirstColumn ? row.label : null;
  }
  if (row.cells && Object.hasOwn(row.cells, column.id)) {
    return row.cells[column.id];
  }
  return isFirstColumn ? row.label : null;
}

function renderSummaryValue(content: ReactNode) {
  if (content === null || content === undefined || content === "") return null;
  if (typeof content === "string" || typeof content === "number") {
    return <span className="fa-dt-text">{content}</span>;
  }
  return content;
}

function SummaryView({
  summaryRef,
  columns,
  rows,
  reorderable = false,
  selectable,
  startRowIndex,
}: DataTableSummaryProps) {
  const m = useDataTableMessages();
  if (!rows.length) return null;
  return (
    <div
      ref={summaryRef}
      role="rowgroup"
      className="glass-inset fa-dt-summary"
      aria-label={m.summary}
    >
      {rows.map((row, rowIndex) => (
        <div
          key={row.id}
          role="row"
          className="fa-dt-row fa-dt-summary-row"
          aria-rowindex={startRowIndex + rowIndex}
          data-summary-row={row.id}
        >
          {reorderable ? (
            <div role="gridcell" className="fa-dt-cell fa-dt-grip" aria-hidden />
          ) : null}
          {selectable ? (
            <div role="gridcell" className="fa-dt-cell fa-dt-select" aria-hidden />
          ) : null}
          {columns.map((column, colIndex) => {
            const isLeading = colIndex === 0;
            const value = resolveFooterCell(row, column, isLeading);
            return (
              <div
                key={column.id}
                role={isLeading ? "rowheader" : "gridcell"}
                aria-label={isLeading && row.ariaLabel ? row.ariaLabel : undefined}
                className="fa-dt-cell fa-dt-summary-cell"
                data-col={column.key}
                data-align={column.meta.align}
                data-pinned={column.pinned ? "" : undefined}
                data-edge={column.edge ? "" : undefined}
                data-group-start={column.groupStart ? "" : undefined}
                style={column.style}
              >
                {renderSummaryValue(value)}
              </div>
            );
          })}
          <div role="gridcell" className="fa-dt-cell fa-dt-trail" aria-hidden />
        </div>
      ))}
    </div>
  );
}

/** Sticky summary / footer rows aligned with pinned and scrolling columns (#62). */
export const DataTableSummary = /* @__PURE__ */ memo(SummaryView);
