import type { CSSProperties, ReactNode } from "react";
import { columnKey, cssVar } from "./layout.js";
import type { ColumnInfo } from "./row.js";

/** Column group metadata for grouped header bands and the Columns menu (#61). */
export interface DataTableColumnGroup {
  /** Group identifier matched against each column's `group` property. */
  id: string;
  /** Display label shown in the sticky group header band and the Columns menu. */
  label: string;
  /** Optional compact icon drawn before the group label. */
  icon?: ReactNode;
  /** Optional tooltip description for the group header cell. */
  description?: string;
}

/** Context passed to custom column header renderers and header click handlers (#63). */
export interface DataTableHeaderContext {
  /** Resolved column id. */
  id: string;
  /** Canonical plain-text column header. */
  header: string;
  /** Column group id, when assigned. */
  group?: string;
  /** Whether the header is currently rendered rotated. */
  rotated: boolean;
  /** Resolved rotation angle in degrees (0 when horizontal). */
  angle: number;
  /** Active sort direction, or `false` when unsorted. */
  sorted: false | "asc" | "desc";
  /** Whether an active filter is applied to this column. */
  filtered: boolean;
}

/** Context passed to column `footer` and table `footerRows` cell renderers (#62). */
export interface DataTableFooterContext {
  /** Resolved column id. */
  id: string;
  /** Canonical plain-text column header. */
  header: string;
  /** Column group id, when assigned. */
  group?: string;
  /** Identifier of the summary row being rendered (`"footer"` for column-level footers). */
  rowId: string;
}

/** A host-supplied sticky summary / footer row rendered at the bottom of the grid (#62). */
export interface DataTableFooterRow {
  /** Stable identifier for this summary row. */
  id: string;
  /** Leading label shown in the first visible column (`role="rowheader"`). */
  label: ReactNode;
  /** Accessible rowheader name when `label` is not plain text. */
  ariaLabel?: string;
  /**
   * Per-column cell values keyed by column id, or a render callback receiving column context.
   * Columns omitted from `cells` render empty (except the leading column, which falls back to `label`).
   */
  cells?:
    | Readonly<Record<string, ReactNode>>
    | ((context: DataTableFooterContext) => ReactNode);
}

/** A single spanning cell in the sticky column-group header band. */
export interface ColumnGroupSpan {
  /** Stable React key for this visual run. */
  key: string;
  /** Group id for grouped spans, or `null` for ungrouped / pinned runs. */
  groupId: string | null;
  /** Resolved display label (empty string for ungrouped runs). */
  label: string;
  /** Optional icon from `DataTableColumnGroup`. */
  icon?: ReactNode;
  /** Optional tooltip description from `DataTableColumnGroup`. */
  description?: string;
  /** Number of visible columns spanned by this band cell. */
  span: number;
  /** 1-based ARIA column index of the first column in this run. */
  colIndex: number;
  /** True when all columns in this run are pinned to the start edge. */
  pinned: boolean;
  /** True when the last column in this run is the pinned scroll edge. */
  edge: boolean;
  /** True when this run begins a new visual group divider. */
  groupStart: boolean;
  /** Flexbox sizing + sticky offset style aligned to the spanned columns' CSS variables. */
  style: CSSProperties;
}

/** Column entry passed to the Columns visibility menu. */
export interface SettingsColumnItem {
  id: string;
  label: string;
  hideable: boolean;
  group?: string;
}

/** Grouped bucket inside the Columns visibility menu. */
export interface SettingsColumnGroup {
  id: string;
  label: string;
  icon?: ReactNode;
  columns: SettingsColumnItem[];
}

/** Look up a group definition, falling back to using the id as the label. */
export function resolveColumnGroup(
  groupId: string,
  groups?: readonly DataTableColumnGroup[],
): DataTableColumnGroup {
  const found = groups?.find((entry) => entry.id === groupId);
  return found ?? { id: groupId, label: groupId };
}

/**
 * Compute visible column ids that begin a new column group boundary and should draw a subtle
 * vertical start divider. Skips the first visible column and columns immediately following a
 * pinned scroll edge (which already draws its own edge line).
 */
export function computeGroupStartIds(
  columns: readonly {
    id: string;
    pinned: boolean;
    edge: boolean;
    meta: { group?: string };
  }[],
): Set<string> {
  const starts = new Set<string>();
  for (let i = 1; i < columns.length; i += 1) {
    const prev = columns[i - 1]!;
    const curr = columns[i]!;
    const prevGroup = prev.meta.group ?? null;
    const currGroup = curr.meta.group ?? null;
    if (prevGroup === currGroup) continue;
    if (!prevGroup && !currGroup) continue;
    if (prev.edge) continue;
    starts.add(curr.id);
  }
  return starts;
}

function sumCssVars(keys: readonly string[], fn: (key: string) => string): string {
  if (keys.length === 1) return `var(${fn(keys[0]!)})`;
  return `calc(${keys.map((k) => `var(${fn(k)})`).join(" + ")})`;
}

/**
 * Build consecutive spanning cells for the sticky column-group header band.
 * Splits runs whenever `group` or `pinned` changes so pinned columns keep `position: sticky`
 * without ever merging across the pinned scroll edge.
 */
export function buildColumnGroupSpans(
  columns: readonly ColumnInfo[],
  groups?: readonly DataTableColumnGroup[],
  leadingColOffset = 0,
): ColumnGroupSpan[] {
  const spans: ColumnGroupSpan[] = [];
  let i = 0;
  while (i < columns.length) {
    const first = columns[i]!;
    const groupId = first.meta.group ?? null;
    const pinned = first.pinned;
    let end = i + 1;
    while (end < columns.length) {
      const next = columns[end]!;
      if ((next.meta.group ?? null) !== groupId || next.pinned !== pinned) break;
      end += 1;
    }
    const run = columns.slice(i, end);
    const keys = run.map((col) => columnKey(col.id));
    const canShrink = run.some((col) => !col.pinned);
    const style: CSSProperties =
      run.length === 1
        ? first.style
        : {
            flexGrow: sumCssVars(keys, cssVar.grow) as unknown as number,
            flexShrink: canShrink ? 1 : 0,
            flexBasis: sumCssVars(keys, cssVar.width),
            minWidth: sumCssVars(keys, cssVar.min),
            maxWidth: sumCssVars(keys, cssVar.max),
            ...(pinned ? { insetInlineStart: `var(${cssVar.start(keys[0]!)})` } : {}),
          };
    const info = groupId ? resolveColumnGroup(groupId, groups) : null;
    const last = run[run.length - 1]!;
    spans.push({
      key: `${groupId ?? "__ungrouped"}:${first.id}`,
      groupId,
      label: info?.label ?? "",
      icon: info?.icon,
      description: info?.description,
      span: run.length,
      colIndex: leadingColOffset + i + 1,
      pinned,
      edge: last.edge,
      groupStart: Boolean(first.groupStart),
      style,
    });
    i = end;
  }
  return spans;
}

/**
 * Partition columns for the Columns visibility menu into ungrouped entries and grouped buckets.
 * Preserves the order declared in `columnGroups`, followed by any ad-hoc column group ids in
 * first-appearance order.
 */
export function partitionSettingsColumns(
  columns: readonly SettingsColumnItem[],
  groups?: readonly DataTableColumnGroup[],
): { ungrouped: SettingsColumnItem[]; grouped: SettingsColumnGroup[] } {
  const ungrouped: SettingsColumnItem[] = [];
  const buckets = new Map<string, SettingsColumnItem[]>();
  for (const col of columns) {
    if (!col.group) {
      ungrouped.push(col);
      continue;
    }
    let list = buckets.get(col.group);
    if (!list) {
      list = [];
      buckets.set(col.group, list);
    }
    list.push(col);
  }
  const orderedIds: string[] = [];
  if (groups) {
    for (const group of groups) {
      if (buckets.has(group.id)) orderedIds.push(group.id);
    }
  }
  for (const id of buckets.keys()) {
    if (!orderedIds.includes(id)) orderedIds.push(id);
  }
  const grouped: SettingsColumnGroup[] = orderedIds.map((id) => {
    const info = resolveColumnGroup(id, groups);
    return {
      id,
      label: info.label,
      icon: info.icon,
      columns: buckets.get(id) ?? [],
    };
  });
  return { ungrouped, grouped };
}

/**
 * Resolve the sticky summary rows to render at the bottom of the table.
 * Explicit `footerRows` win; otherwise, if any visible column supplies `footer`, a single
 * summary row is synthesized from those column footers.
 */
export function resolveSummaryRows(
  columns: readonly ColumnInfo[],
  footerRows?: readonly DataTableFooterRow[],
): readonly DataTableFooterRow[] {
  if (footerRows && footerRows.length > 0) return footerRows;
  const hasColumnFooter = columns.some((col) => col.meta.footer !== undefined);
  if (!hasColumnFooter) return [];
  const byId = new Map(columns.map((col) => [col.id, col]));
  return [
    {
      id: "footer",
      label: null,
      cells: (ctx) => {
        const col = byId.get(ctx.id);
        const footer = col?.meta.footer;
        if (typeof footer === "function") return footer(ctx);
        return footer ?? null;
      },
    },
  ];
}
