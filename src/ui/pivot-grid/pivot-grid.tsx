import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"
import { cx } from "../../lib/cx.js"
import { readingKey } from "../../lib/direction.js"
import { useMessages } from "../../lib/i18n/use-messages.js"
import { useScrollEdges } from "../../lib/use-scroll-edges.js"
import { pivotGridMessages, type PivotGridMessages } from "./messages.js"

/** A row or column of a PivotGrid: one value of the field on that axis. */
export interface PivotAxisItem {
  id: string
  /** The heading. */
  label: ReactNode
  /** A second line under a row heading (a role, a site). */
  detail?: ReactNode
  /** The heading as plain text, for each cell's accessible name. Required when `label` is not a string. */
  text?: string
}

/** What one cell of a PivotGrid shows. */
export interface PivotGridCell {
  /** The value as drawn: a count, a status, a mark. */
  content: ReactNode
  /** The value in words, for the cell's accessible name: "3 work orders", "Expired". */
  label: string
  /** Shading from 0 to 1, drawn in the accent: a count's share of the largest. */
  weight?: number
  /** A status fill instead of `weight`. */
  tone?: "danger" | "warning" | "success" | "info" | "accent"
  /** Nothing here: drawn quietly, and `onActivate` is not called for it. */
  empty?: boolean
}

export interface PivotGridProps {
  /** The rows, top to bottom. */
  rows: readonly PivotAxisItem[]
  /** The columns, in reading order. */
  columns: readonly PivotAxisItem[]
  /** The cell where a row and a column meet. Called for every cell on each render, so keep it cheap (see `pivotCounts`). */
  cell: (rowId: string, columnId: string) => PivotGridCell
  /** A row's total, in a column after the last. Leave out for no totals column. */
  rowTotal?: (rowId: string) => ReactNode
  /** A column's total, in a row after the last. Leave out for no totals row. */
  columnTotal?: (columnId: string) => ReactNode
  /** The total of everything, where the totals row and column meet. */
  grandTotal?: ReactNode
  /** The top start corner: name the two fields ("Site / Stage"). */
  corner?: ReactNode
  /**
   * Called when a cell that is not `empty` is clicked or receives Enter or Space: usually,
   * narrow the collection to that row's and column's values and show the rows.
   */
  onActivate?: (rowId: string, columnId: string) => void
  /** Names the grid. */
  "aria-label"?: string
  /** IDs of elements that name the grid, in place of `aria-label`. */
  "aria-labelledby"?: string
  /** Replaces built-in wording. */
  labels?: Partial<PivotGridMessages>
  /** The locale of built-in wording. Default: the app's. */
  locale?: string
  className?: string
}

const textOf = (item: PivotAxisItem) => item.text ?? (typeof item.label === "string" ? item.label : item.id)

/**
 * Two fields across, one value in each cell: work by site and stage, people by certificate.
 * The grid owns the axes, totals, focus and keyboard; the host owns each cell's content. Counts
 * shade by `weight`, statuses fill by `tone`.
 *
 * It is an ARIA grid with one tab stop. The arrow keys move between cells, Home and End go to the
 * start and end of the row (with Ctrl, of the grid), and Enter, Space or a click activates a
 * cell. Row and column headings stay in view while it scrolls. Draw it inside a Panel body.
 */
export function PivotGrid({
  rows,
  columns,
  cell,
  rowTotal,
  columnTotal,
  grandTotal,
  corner,
  onActivate,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  labels,
  locale,
  className,
}: PivotGridProps) {
  const t = useMessages(pivotGridMessages, { labels, locale })
  const [focus, setFocus] = useState<[number, number]>([0, 0])
  const table = useRef<HTMLTableElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  // Headings take an opaque base only while cells scroll beneath them.
  const edges = useScrollEdges(scroller)
  // A grid that shrank keeps its tab stop on a cell that exists.
  const focusRow = Math.min(focus[0], rows.length - 1)
  const focusColumn = Math.min(focus[1], columns.length - 1)

  const move = (row: number, column: number) => {
    const r = Math.min(Math.max(row, 0), rows.length - 1)
    const c = Math.min(Math.max(column, 0), columns.length - 1)
    setFocus([r, c])
    table.current?.querySelector<HTMLElement>(`[data-cell="${r}:${c}"]`)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, r: number, c: number, activatable: boolean) => {
    if (event.altKey || event.metaKey) return
    const key = readingKey(event.key, event.currentTarget)
    const ctrl = event.ctrlKey
    if (ctrl && key !== "Home" && key !== "End") return
    if (key === "ArrowDown") move(r + 1, c)
    else if (key === "ArrowUp") move(r - 1, c)
    else if (key === "ArrowRight") move(r, c + 1)
    else if (key === "ArrowLeft") move(r, c - 1)
    else if (key === "Home") move(ctrl ? 0 : r, 0)
    else if (key === "End") move(ctrl ? rows.length - 1 : r, columns.length - 1)
    else if ((key === "Enter" || key === " ") && activatable) onActivate?.(rows[r]!.id, columns[c]!.id)
    else return
    event.preventDefault()
  }

  return (
    <div
      ref={scroller}
      className={cx("fa-pivot", className)}
      data-scrolled-top={edges.top ? "" : undefined}
      data-overflow-inline={edges.left || edges.right ? "" : undefined}
    >
      <table ref={table} role="grid" aria-label={label} aria-labelledby={labelledBy} className="fa-pivot-table">
        <thead>
          <tr>
            <th scope="col" className="fa-pivot-corner">
              {corner}
            </th>
            {columns.map((column) => (
              <th key={column.id} scope="col" className="fa-pivot-col">
                {column.label}
              </th>
            ))}
            {rowTotal ? (
              <th scope="col" className="fa-pivot-col" data-total="">
                {t.total}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={row.id}>
              <th scope="row" className="fa-pivot-row">
                <span className="fa-pivot-row-label">{row.label}</span>
                {row.detail ? <span className="fa-pivot-row-detail">{row.detail}</span> : null}
              </th>
              {columns.map((column, c) => {
                const value = cell(row.id, column.id)
                const activatable = Boolean(onActivate) && !value.empty
                return (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the key handler is onKeyDown (Enter and Space)
                  <td
                    key={column.id}
                    role="gridcell"
                    className="fa-pivot-cell"
                    data-cell={`${r}:${c}`}
                    tabIndex={r === focusRow && c === focusColumn ? 0 : -1}
                    aria-label={t.cell({ row: textOf(row), column: textOf(column), value: value.label })}
                    data-tone={value.tone}
                    data-empty={value.empty ? "" : undefined}
                    data-activatable={activatable ? "" : undefined}
                    style={value.weight !== undefined && !value.tone ? ({ "--_weight": Math.min(Math.max(value.weight, 0), 1) } as CSSProperties) : undefined}
                    onFocus={() => setFocus([r, c])}
                    onClick={activatable ? () => onActivate?.(row.id, column.id) : undefined}
                    onKeyDown={(event) => onKeyDown(event, r, c, activatable)}
                  >
                    {value.content}
                  </td>
                )
              })}
              {rowTotal ? (
                <td className="fa-pivot-total" role="gridcell">
                  {rowTotal(row.id)}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
        {columnTotal ? (
          <tfoot>
            <tr>
              <th scope="row" className="fa-pivot-row" data-total="">
                {t.total}
              </th>
              {columns.map((column) => (
                <td key={column.id} className="fa-pivot-total" role="gridcell">
                  {columnTotal(column.id)}
                </td>
              ))}
              {rowTotal ? (
                <td className="fa-pivot-total" role="gridcell">
                  {grandTotal}
                </td>
              ) : null}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  )
}
