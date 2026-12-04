import type { ActionSet } from "../../lib/actions/actions.js";
import {
  columnFilteringFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  metaHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import type {
  DataTableFooterContext,
  DataTableHeaderContext,
} from "./column-groups.js";
import type { DataTableColumnEdit } from "./edit-types.js";
import type { FilterSpec } from "./filters/types.js";
import type { HeaderRotateSetting } from "./header-rotate.js";

/**
 * How a column behaves in the card list below the table's minimum width. `media` draws the
 * column's cell across the top of the card, above the title (a photo or a preview), in the
 * column's `media.ratio`.
 */
export type CardRole = "title" | "subtitle" | "status" | "meta" | "media" | "hidden";
export type ColumnAlign = "start" | "center" | "end";
/** The placeholder a column draws while the table loads (same boxes as the real cell). */
export type CellSkeleton =
  "text" | "identity" | "badge" | "number" | "sparkline" | "time" | "media" | "none";

/**
 * Glass UX column metadata, resolved with defaults by `createDataTableColumns`. Widths are rem
 * so columns scale with --ui-scale like everything else.
 */
/** The entity a cell shows when it is not the row's own: its name, actions and target. */
export interface DataTableCellEntity<U = unknown> {
  /** Names the menu: "Actions for Northwind Studio". */
  name: string;
  /** The entity's actions, as its own surfaces offer them. */
  actions: ActionSet<U>;
  /** The entity the actions run against. */
  target: U;
}

export interface DataColumnMeta {
  /** Plain-text column name for menus, card labels and the "+N" detail. */
  label: string;
  /** Inline editing metadata; column helpers preserve the accessor type. */
  edit?: DataTableColumnEdit<any, any>;
  /** Predicate controlling edit availability. */
  editable?: boolean | ((row: any) => boolean);
  /** Plain data for export instead of the accessor. */
  exportValue?: (row: any) => unknown;
  /** The entity this cell shows, for right-click in the cell. */
  entity?: (row: any) => DataTableCellEntity<any> | null | undefined;
  /** 1 = never hide … 5 = hide first. */
  priority: number;
  /** Available width or named width tier. */
  width: number;
  minWidth: number;
  maxWidth: number;
  /** Alignment of the overlay relative to its anchor. */
  align: ColumnAlign;
  /** Pinned to the start edge by default (the identity column). */
  pin: boolean;
  /** Single line with an ellipsis, or wrap to at most two lines. */
  truncate: "ellipsis" | "wrap";
  cardRole: CardRole;
  /** A `media` column's aspect ratio on a card and in its table cell ("4 / 3"). */
  mediaRatio?: string;
  /** May take a share of spare width. */
  grow: boolean;
  /** Flash the cell when a live update changes its value. */
  flash: boolean;
  /** Can be hidden from the column menu. */
  hideable: boolean;
  /** Can be resized from the header edge or column menu (default true). */
  resizable: boolean;
  /** Can be reordered by dragging or from the column menu (default true). */
  reorderable: boolean;
  /** A filter with no column: never drawn, listed, shown on a card or exported. */
  filterOnly: boolean;
  skeleton: CellSkeleton;
  /** No cell renderer: the value renders as truncating text. */
  plain: boolean;
  /** How the column filters (R16.7), or null when it does not. */
  filter: FilterSpec | null;
  /** Why the column has no filter (`filter: { none: "…" }`). */
  noFilter?: string;
  /** Per-column header rotation (`true` = -45°, `false`/0 = horizontal, or degrees in `[-90, 90]`). */
  headerRotate?: HeaderRotateSetting;
  /** Column group id for grouped header bands, vertical dividers and group toggles in the Columns menu (#61). */
  group?: string;
  /** Compact decorative icon rendered beside the column header label (#63). */
  headerIcon?: ReactNode;
  /** Extra tooltip text explaining the column header (#63). */
  headerDescription?: string;
  /** Custom column header label renderer; plain `header` stays the canonical accessible name (#63). */
  renderHeader?: (context: DataTableHeaderContext) => ReactNode;
  /** Click/activation callback for non-sortable column headers (#63). */
  onHeaderClick?: (context: DataTableHeaderContext) => void;
  /** Host-supplied single-row summary cell for this column (#62). */
  footer?: ReactNode | ((context: DataTableFooterContext) => ReactNode);
}

/**
 * The TanStack Table v9 features every DataTable registers. Sorting, filtering and
 * pagination are server-side (`manualSorting`, `manualFiltering`, `manualPagination`);
 * visibility, sizing and pinning are driven by the container (R16.2) and the column menu.
 */
export const dataTableFeatures = /* @__PURE__ */ tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
  columnSizingFeature,
  columnPinningFeature,
  columnMeta: /* @__PURE__ */ metaHelper<DataColumnMeta>(),
});

export type DataTableFeatures = typeof dataTableFeatures;
