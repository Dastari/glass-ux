import type { DataTableCellEntity } from "./features.js";
import {
  createColumnHelper,
  type AccessorFn,
  type CellContext,
  type ColumnDef,
  type DeepKeys,
  type DeepValue,
  type RowData,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import type {
  DataTableFooterContext,
  DataTableHeaderContext,
} from "./column-groups.js";
import type {
  CardRole,
  CellSkeleton,
  ColumnAlign,
  DataColumnMeta,
  DataTableFeatures,
} from "./features.js";
import { isNoFilter, type ColumnFilterSetting } from "./filters/types.js";
import type { HeaderRotateSetting } from "./header-rotate.js";

import type { DataTableColumnEdit } from "./edit-types.js";

export type ColumnPriority = 1 | 2 | 3 | 4 | 5;

/**
 * A Glass UX column: a TanStack v9 column definition plus the metadata the table needs to
 * lay itself out against its container. Widths are rem.
 */
export interface DataColumnSpec<T extends RowData, V = unknown> {
  id?: string;
  /** Inline editor, typed to this accessor's value. Requires the table's onCellEdit. */
  edit?: DataTableColumnEdit<T, V>;
  /** Allow edits for all rows or only matching rows (default true with edit). */
  editable?: boolean | ((row: T) => boolean);
  /** Plain export data. Defaults to the raw accessor value, never rendered JSX. */
  exportValue?: (row: T) => unknown;
  /**
   * The entity this column's cell shows, when it is another than the row's own: a device's
   * Organisation or Site. Right-click in that cell offers its actions in place of the row's, run by
   * the shared runner (not the table's `onAction`). Return null for a row with none.
   */
  entity?: (row: T) => DataTableCellEntity<any> | null | undefined;
  /** Column name. Also labels the field in cards, the "+N" detail and menus. */
  header: string;
  /** Cell renderer. Return a string for plain text (it truncates with an ellipsis). */
  cell?: (context: CellContext<DataTableFeatures, T, V>) => ReactNode;
  /** 1 = never hide … 5 = hide first when the container narrows (default 3). */
  priority?: ColumnPriority;
  /** Preferred width in rem (default 10). */
  width?: number;
  /** Narrowest the column may shrink to before it hides (default 80% of width). */
  minWidth?: number;
  /** Widest the column may grow to when there is spare room (default 250% of width). */
  maxWidth?: number;
  /** Alignment of the overlay relative to its anchor. */
  align?: ColumnAlign;
  /** Pin to the start edge. Pinned columns never hide and never shrink. */
  pin?: boolean;
  /** "ellipsis" (default) or "wrap" to at most two lines. */
  truncate?: "ellipsis" | "wrap";
  /** Role in the card list (default: meta for priority ≤ 3, otherwise hidden). */
  cardRole?: CardRole;
  /**
   * With `cardRole: "media"`: the box the cell fills, as a CSS aspect ratio (default "4 / 3").
   * Cards draw it across their top; the table draws it as a thumbnail the row's height. An
   * `img` or `video` in the cell covers the box.
   */
  media?: { ratio?: string };
  /** The server can sort by this column. Shift-click adds it to a multi-sort. */
  sortable?: boolean;
  /** Sort descending on the first click (times, numbers). */
  sortDescFirst?: boolean;
  /** Take a share of spare width (default true). */
  grow?: boolean;
  /** Flash when a live update changes the value (default true). */
  flash?: boolean;
  /** Allow hiding from the column menu (default true, except pinned columns). */
  hideable?: boolean;
  /** Allow resizing this column from the header edge and column menu (default true). */
  resizable?: boolean;
  /** Allow reordering this column by dragging its grip or from the column menu (default true). */
  reorderable?: boolean;
  /**
   * A filter with no column: it appears in the Filters menu and matches rows, and is never drawn,
   * listed in the column menu, shown on a card or exported. Give it a `filter`. Default false.
   */
  filterOnly?: boolean;
  /** Placeholder shape while loading (default text; number for end-aligned columns, media for a media column). */
  skeleton?: CellSkeleton;
  /**
   * How the server filters this column (R16.7): `filters.options({ field: "Os", … })`, or
   * `{ none: "reason" }` when it truly cannot be narrowed. See docs/data-filters.md.
   */
  filter?: ColumnFilterSetting;
  /**
   * Rotate this column's header text by an angle in degrees (`[-90, 90]`), e.g. `-45`, `-60`,
   * `-90`, or `45`. Pass `true` for the default `-45°` (or the table rule's angle), or `false`/`0`
   * to keep this column horizontal even when the table sets `headerRotate`. Mirrors in RTL.
   */
  headerRotate?: HeaderRotateSetting;
  /**
   * Column group identifier (#61). Consecutive visible columns with the same group render
   * under a spanning header cell in the table's sticky group band, get subtle dividers between
   * adjacent groups, and appear together under a group toggle in the Columns menu.
   */
  group?: string;
  /**
   * Compact decorative icon rendered beside the header label (#63). Works in both horizontal
   * and rotated headers; hidden from assistive technology so `header` remains the accessible name.
   */
  headerIcon?: ReactNode;
  /**
   * Optional tooltip description shown alongside the plain-text `header` on hover or focus (#63).
   */
  headerDescription?: string;
  /**
   * Custom header content renderer (#63). Plain string `header` stays required as the accessible
   * name, column menu label, card label and export header. Avoid nesting interactive controls
   * inside sortable columns; use `onHeaderClick` or a non-sortable column instead.
   */
  renderHeader?: (context: DataTableHeaderContext) => ReactNode;
  /**
   * Called when the person activates a non-sortable column header (click, Enter or Space), e.g.
   * to open a detail sheet for a matrix column (#63). Ignored when `sortable` is true.
   */
  onHeaderClick?: (context: DataTableHeaderContext) => void;
  /**
   * Host-supplied summary / footer cell rendered in the sticky bottom summary row (#62).
   * Pass host-computed totals so server-paged tables reflect the full filtered dataset.
   */
  footer?: ReactNode | ((context: DataTableFooterContext) => ReactNode);
}

export type DataTableColumn<T extends RowData> = ColumnDef<
  DataTableFeatures,
  T,
  any
>;

const round = (value: number) => Math.round(value * 100) / 100;

/** Resolves a column spec into its column meta, applying defaults: width 10rem, min 0.8× and max 2.5× width, priority 3 (1 when pinned), start alignment, ellipsis truncation and a filter only when the column can be filtered. */
export function resolveColumnMeta(
  spec: DataColumnSpec<never, never>,
): DataColumnMeta {
  const width = spec.width ?? 10;
  const minWidth = Math.min(spec.minWidth ?? round(width * 0.8), width);
  const maxWidth = Math.max(spec.maxWidth ?? round(width * 2.5), width);
  const pin = Boolean(spec.pin);
  const priority = pin ? 1 : (spec.priority ?? 3);
  const align = spec.align ?? "start";
  return {
    label: spec.header,
    edit: spec.edit as DataColumnMeta["edit"],
    editable: spec.editable as DataColumnMeta["editable"],
    exportValue: spec.exportValue as DataColumnMeta["exportValue"],
    entity: spec.entity as DataColumnMeta["entity"],
    priority,
    width,
    minWidth,
    maxWidth,
    align,
    pin,
    truncate: spec.truncate ?? "ellipsis",
    cardRole: spec.cardRole ?? (priority <= 3 ? "meta" : "hidden"),
    ...(spec.cardRole === "media" ? { mediaRatio: spec.media?.ratio ?? "4 / 3" } : {}),
    grow: spec.grow ?? true,
    flash: spec.flash ?? true,
    hideable: spec.filterOnly ? false : (spec.hideable ?? !pin),
    resizable: spec.resizable ?? true,
    reorderable: spec.reorderable ?? true,
    filterOnly: Boolean(spec.filterOnly),
    skeleton: spec.skeleton ?? (spec.cardRole === "media" ? "media" : align === "end" ? "number" : "text"),
    plain: !spec.cell,
    filter: spec.filter && !isNoFilter(spec.filter) ? spec.filter : null,
    ...(isNoFilter(spec.filter) ? { noFilter: spec.filter.none } : {}),
    ...(spec.headerRotate !== undefined
      ? { headerRotate: spec.headerRotate }
      : {}),
    ...(spec.group !== undefined ? { group: spec.group } : {}),
    ...(spec.headerIcon !== undefined ? { headerIcon: spec.headerIcon } : {}),
    ...(spec.headerDescription !== undefined
      ? { headerDescription: spec.headerDescription }
      : {}),
    ...(spec.renderHeader ? { renderHeader: spec.renderHeader } : {}),
    ...(spec.onHeaderClick ? { onHeaderClick: spec.onHeaderClick } : {}),
    ...(spec.footer !== undefined ? { footer: spec.footer } : {}),
  };
}

function toDefinition(spec: DataColumnSpec<never, never>) {
  const meta = resolveColumnMeta(spec);
  return {
    ...(spec.id ? { id: spec.id } : {}),
    header: spec.header,
    ...(spec.cell ? { cell: spec.cell } : {}),
    size: meta.width,
    minSize: meta.minWidth,
    maxSize: meta.maxWidth,
    enableSorting: Boolean(spec.sortable),
    enableColumnFilter: Boolean(meta.filter),
    ...(spec.sortDescFirst !== undefined
      ? { sortDescFirst: spec.sortDescFirst }
      : {}),
    enableHiding: meta.hideable,
    meta,
  };
}

type AccessorValue<T extends RowData, TAccessor> =
  TAccessor extends AccessorFn<T, infer TReturn>
    ? TReturn
    : TAccessor extends DeepKeys<T>
      ? DeepValue<T, TAccessor>
      : never;

/**
 * Column helper bound to the DataTable feature set. Keep the result at module scope (or
 * memoised) so the table's column model stays stable.
 *
 *   const col = createDataTableColumns<Endpoint>()
 *   export const columns = col.columns([
 *     col.accessor("name", { header: "Endpoint", pin: true, width: 16, cardRole: "title", sortable: true }),
 *     col.accessor("lastSeen", { header: "Last seen", priority: 2, width: 8, sortable: true, sortDescFirst: true }),
 *   ])
 */
export function createDataTableColumns<T extends RowData>() {
  const helper = createColumnHelper<DataTableFeatures, T>();
  return {
    accessor<
      TAccessor extends AccessorFn<T> | DeepKeys<T>,
      TValue extends AccessorValue<T, TAccessor>,
    >(
      accessor: TAccessor,
      spec: DataColumnSpec<T, TValue>,
    ): ColumnDef<DataTableFeatures, T, TValue> {
      return helper.accessor(
        accessor as never,
        toDefinition(spec as unknown as DataColumnSpec<never, never>) as never,
      ) as never;
    },
    /** A column without an accessor (computed content). Needs an id. */
    display(
      spec: DataColumnSpec<T, unknown> & { id: string },
    ): ColumnDef<DataTableFeatures, T, unknown> {
      return helper.display(
        toDefinition(spec as unknown as DataColumnSpec<never, never>) as never,
      ) as never;
    },
    columns: helper.columns,
  };
}

/**
 * A column's id as TanStack resolves it: the explicit id, else the accessor key (dots
 * become underscores), else a string header.
 */
export function columnIdOf(def: {
  id?: string;
  accessorKey?: unknown;
  header?: unknown;
}): string {
  if (def.id) return def.id;
  if (def.accessorKey !== undefined)
    return String(def.accessorKey).replaceAll(".", "_");
  return typeof def.header === "string" ? def.header : "";
}

/** Resolved metadata for a TanStack column (defaults applied even for raw definitions). */
export function metaOf(column: {
  columnDef: { meta?: DataColumnMeta; header?: unknown };
  id: string;
}): DataColumnMeta {
  return (
    column.columnDef.meta ??
    resolveColumnMeta({
      header:
        typeof column.columnDef.header === "string"
          ? column.columnDef.header
          : column.id,
    })
  );
}
