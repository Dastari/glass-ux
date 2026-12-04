/**
 * Rotated column headers for DataTable: resolves per-column and table-level/rule-based
 * rotation angles and computes the exact header height and horizontal overhang needed so
 * angled labels never clip or overlap. Pure math so it scales with `--ui-scale` and is
 * unit-tested without a DOM.
 */
import type { DataColumnMeta } from "./features.js";

/** Default header rotation angle in degrees (rises toward the reading end in LTR and RTL). */
export const DEFAULT_HEADER_ROTATE_ANGLE = -45;

/** Default maximum height (in rem) allocated to rotated headers before labels truncate. */
export const DEFAULT_HEADER_ROTATE_MAX_HEIGHT = 9.5;

/** Minimum sensible cap (in rem) when a caller configures `maxHeight`. */
const MIN_HEADER_ROTATE_MAX_HEIGHT = 3;

/**
 * Per-column header rotation setting:
 * - `true`: rotate at the default angle (`-45°`, or the table rule's configured angle)
 * - `false` or `0`: keep horizontal (overrides a table-level `headerRotate` rule)
 * - `number`: rotation angle in degrees, clamped to `[-90, 90]`. Negative angles rise toward
 *   the reading end (classic matrix slant); positive angles descend into the column;
 *   `-90` / `90` runs vertically. Mirrors automatically in RTL.
 */
export type HeaderRotateSetting = boolean | number;

/** Column information passed to a table-level `headerRotate` rule or predicate. */
export interface DataTableHeaderRotateContext {
  /** Column id. */
  id: string;
  /** Column header text (`meta.label`). */
  label: string;
  /** Display index among visible columns (0-based). */
  index: number;
  /** Resolved column metadata (width, minWidth, align, pin, priority, …). */
  meta: DataColumnMeta;
  /** Whether the column is currently pinned. */
  pinned: boolean;
  /** Current resolved width in rem (user-resized or default). */
  width: number;
}

/**
 * Declarative rule for rotating column headers across a `DataTable`.
 *
 * @example
 * // Skills/feature matrix: keep wide label columns horizontal, rotate narrow columns at -45°
 * <DataTable headerRotate={{ angle: -45, maxWidth: 5 }} ... />
 */
export interface DataTableHeaderRotateRule {
  /** Rotation angle in degrees, clamped to `[-90, 90]`. Default `-45`. */
  angle?: number;
  /** Rotate only columns whose current width (in rem) is at or below this threshold. */
  maxWidth?: number;
  /** Skip pinned columns unless the column opts in itself (default `true`). */
  excludePinned?: boolean;
  /** Maximum height (in rem) allocated to rotated headers before labels truncate. Default `9.5`. */
  maxHeight?: number;
  /** Optional predicate combined with `maxWidth` and `excludePinned`. */
  when?: (column: DataTableHeaderRotateContext) => boolean;
}

/**
 * Table-level rotated header configuration:
 * - `boolean | number`: rotate every non-pinned column (`true` = `-45°`, `number` = degrees, `false`/`0` = off)
 * - {@link DataTableHeaderRotateRule}: declarative rule (`angle`, `maxWidth`, `excludePinned`, `maxHeight`, `when`)
 * - function: per-column rule returning `true`, a degree angle, or `false`/`0`/`undefined` to stay horizontal
 *
 * A column's own `headerRotate` setting always takes precedence over the table-level rule.
 */
export type DataTableHeaderRotate =
  | boolean
  | number
  | DataTableHeaderRotateRule
  | ((
      column: DataTableHeaderRotateContext,
    ) => HeaderRotateSetting | undefined);

const clampAngle = (deg: number) =>
  Math.round(Math.max(-90, Math.min(90, deg)) * 100) / 100;

/** Normalise a rotation setting to a non-zero clamped degree angle in `[-90, 90]`, or `null` when horizontal. */
export function normaliseHeaderAngle(
  setting: HeaderRotateSetting | undefined,
  fallbackAngle = DEFAULT_HEADER_ROTATE_ANGLE,
): number | null {
  if (setting === undefined || setting === false) return null;
  const raw = setting === true ? fallbackAngle : setting;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw === 0) {
    return null;
  }
  const clamped = clampAngle(raw);
  return clamped === 0 ? null : clamped;
}

/** Default angle advertised by a table-level `headerRotate` prop (used when a column passes `headerRotate: true`). */
function tableDefaultAngle(rule: DataTableHeaderRotate | undefined): number {
  if (typeof rule === "number" && Number.isFinite(rule) && rule !== 0) {
    return clampAngle(rule);
  }
  if (
    typeof rule === "object" &&
    rule !== null &&
    typeof rule.angle === "number" &&
    Number.isFinite(rule.angle) &&
    rule.angle !== 0
  ) {
    return clampAngle(rule.angle);
  }
  return DEFAULT_HEADER_ROTATE_ANGLE;
}

/**
 * Resolve the effective header rotation angle for one column.
 * A column's own `headerRotate` (`false`, `0`, `true`, or a degree number) always overrides
 * the table-level rule.
 */
export function resolveHeaderAngle(
  column: DataTableHeaderRotateContext,
  tableRule: DataTableHeaderRotate | undefined,
): number | null {
  const own = column.meta.headerRotate;
  if (own !== undefined) {
    return normaliseHeaderAngle(own, tableDefaultAngle(tableRule));
  }
  if (tableRule === undefined || tableRule === false || tableRule === 0) {
    return null;
  }
  if (tableRule === true) {
    return column.pinned ? null : DEFAULT_HEADER_ROTATE_ANGLE;
  }
  if (typeof tableRule === "number") {
    return column.pinned ? null : normaliseHeaderAngle(tableRule);
  }
  if (typeof tableRule === "function") {
    return normaliseHeaderAngle(tableRule(column));
  }
  const excludePinned = tableRule.excludePinned ?? true;
  if (excludePinned && column.pinned) return null;
  if (tableRule.maxWidth !== undefined && column.width > tableRule.maxWidth) {
    return null;
  }
  if (tableRule.when && !tableRule.when(column)) return null;
  return normaliseHeaderAngle(tableRule.angle ?? DEFAULT_HEADER_ROTATE_ANGLE);
}

/** Maximum header height (in rem) for rotated columns. */
export function headerRotateMaxHeightRem(
  tableRule: DataTableHeaderRotate | undefined,
): number {
  if (
    typeof tableRule === "object" &&
    tableRule !== null &&
    typeof tableRule.maxHeight === "number" &&
    Number.isFinite(tableRule.maxHeight) &&
    tableRule.maxHeight > 0
  ) {
    return Math.max(MIN_HEADER_ROTATE_MAX_HEIGHT, tableRule.maxHeight);
  }
  return DEFAULT_HEADER_ROTATE_MAX_HEIGHT;
}

/**
 * Maximum unrotated label length (in rem) that fits vertically inside `maxHeightRem` at `angleDeg`.
 * Used as CSS `max-inline-size` on `.fa-dt-th-rot` so long labels ellipsise cleanly at the cap.
 */
export function maxRotatedLabelRem(
  angleDeg: number,
  maxHeightRem: number,
  verticalPadRem = 1,
  lineHeightRem = 1.125,
): number {
  const rad = (Math.abs(angleDeg) * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const available = maxHeightRem - verticalPadRem - lineHeightRem * cos;
  if (sin < 0.05) return Math.max(2, maxHeightRem * 2);
  return Math.round(Math.max(2, available / sin) * 1000) / 1000;
}

/**
 * Skew angle (in degrees) for a rotated column's parallelogram hover/focus lane so it runs
 * parallel to the rotated label text (`-45°` → `-45°`, `-60°` → `-30°`, `-90°` → `0°`,
 * `+45°` → `+45°`). Clamped to `[-65°, 65°]` for very shallow angles.
 */
export function rotatedSkewDeg(angleDeg: number): number {
  const abs = Math.min(90, Math.max(0, Math.abs(angleDeg)));
  const mag = Math.min(65, Math.max(0, 90 - abs));
  if (mag === 0) return 0;
  const signed = angleDeg < 0 ? -mag : mag;
  return Math.round(signed * 100) / 100;
}

/** Tangent of {@link rotatedSkewDeg}, used in CSS to position top-end tools along the slant. */
export function rotatedSkewTan(angleDeg: number): number {
  const rad = (rotatedSkewDeg(angleDeg) * Math.PI) / 180;
  return Math.round(Math.tan(rad) * 10000) / 10000;
}

/**
 * Vertical shift factor `(1 - cos(|θ|)) / 2` applied to `translateY` (as a percentage of the
 * label's line height) so the lowest rotated corner sits flush with the bottom padding at
 * every angle from 1° to 90°.
 */
export function rotatedBaselineShiftPercent(angleDeg: number): number {
  const rad = (Math.abs(angleDeg) * Math.PI) / 180;
  return Math.round(((1 - Math.cos(rad)) / 2) * 10000) / 100;
}

export interface RotatedHeaderMeasurement {
  /** Non-zero rotation angle in degrees in `[-90, 90]`. */
  angleDeg: number;
  /** Unrotated natural inline width of the label strip (px). */
  labelWidthPx: number;
  /** Unrotated block height of the label strip (px). */
  lineHeightPx: number;
  /** Rendered width of this column's header cell (px). */
  columnWidthPx: number;
  /** Distance from the header row's reading-start edge to this column's start edge (px). */
  offsetStartPx: number;
  /** Distance from this column's end edge to the end of the last data column (px). */
  offsetEndPx: number;
}

export interface RotatedHeaderGeometry {
  /** Allocated header height (px), clamped between `baseHeightPx` and `maxHeightPx`. */
  heightPx: number;
  /** Extra start-edge padding (px) needed for positive-angle labels overhanging the start edge. */
  overhangStartPx: number;
  /** Minimum trailing width (px) needed so negative-angle labels do not clip at the end edge. */
  overhangEndPx: number;
}

/**
 * Compute exact header height and start/end overhang from measured unrotated header labels.
 */
export function computeRotatedHeaderMetrics(
  items: readonly RotatedHeaderMeasurement[],
  options: {
    baseHeightPx: number;
    maxHeightPx: number;
    padTopPx: number;
    padBottomPx: number;
    edgeSlackPx?: number;
  },
): RotatedHeaderGeometry {
  const {
    baseHeightPx,
    maxHeightPx,
    padTopPx,
    padBottomPx,
    edgeSlackPx = 24,
  } = options;
  let heightPx = baseHeightPx;
  let overhangStartPx = 0;
  let overhangEndPx = 0;

  for (const item of items) {
    const rad = (Math.abs(item.angleDeg) * Math.PI) / 180;
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    const maxLabelPx =
      sin > 1e-4
        ? Math.max(
            0,
            (maxHeightPx - padTopPx - padBottomPx - item.lineHeightPx * cos) /
              sin,
          )
        : item.labelWidthPx;
    const lengthPx = Math.min(item.labelWidthPx, maxLabelPx);
    const neededHeight =
      padTopPx + padBottomPx + lengthPx * sin + item.lineHeightPx * cos;
    if (neededHeight > heightPx) heightPx = neededHeight;

    // Horizontal reach from the column's horizontal center toward the tilted side.
    const reachPx = lengthPx * cos + item.lineHeightPx * 0.5 * sin;
    const slackPx = edgeSlackPx * cos;
    if (item.angleDeg < 0) {
      const pastLastCol =
        reachPx - item.columnWidthPx / 2 - item.offsetEndPx + slackPx;
      if (pastLastCol > overhangEndPx) overhangEndPx = pastLastCol;
    } else if (item.angleDeg > 0) {
      const pastStart =
        reachPx - item.columnWidthPx / 2 - item.offsetStartPx + slackPx;
      if (pastStart > overhangStartPx) overhangStartPx = pastStart;
    }
  }

  return {
    heightPx: Math.ceil(Math.min(maxHeightPx, Math.max(baseHeightPx, heightPx))),
    overhangStartPx: Math.ceil(Math.max(0, overhangStartPx)),
    overhangEndPx: Math.ceil(Math.max(0, overhangEndPx)),
  };
}
