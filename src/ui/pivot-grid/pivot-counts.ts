/** How many items fall in each cell, row and column of a pivot, from `pivotCounts`. */
export interface PivotCounts {
  /** Items in one cell. */
  get: (rowId: string, columnId: string) => number
  /** Items in a row. */
  row: (rowId: string) => number
  /** Items in a column. */
  column: (columnId: string) => number
  /** The largest cell: divide by it for a cell's `weight`. At least 1. */
  max: number
  /** Every item counted. */
  total: number
}

/**
 * Count items by two fields, for a PivotGrid of counts: `rowOf` and `columnOf` return the id of
 * the row and column an item falls in. Items whose row or column the grid does not show still
 * count towards the other axis and the total.
 *
 * @example
 * const counts = pivotCounts(orders, (order) => order.site, (order) => order.stage)
 * cell={(site, stage) => ({ content: counts.get(site, stage), weight: counts.get(site, stage) / counts.max, label: … })}
 */
export function pivotCounts<T>(items: readonly T[], rowOf: (item: T) => string, columnOf: (item: T) => string): PivotCounts {
  const cells = new Map<string, Map<string, number>>()
  const rows = new Map<string, number>()
  const columns = new Map<string, number>()
  let max = 1
  for (const item of items) {
    const row = rowOf(item)
    const column = columnOf(item)
    let line = cells.get(row)
    if (!line) cells.set(row, (line = new Map()))
    const count = (line.get(column) ?? 0) + 1
    line.set(column, count)
    if (count > max) max = count
    rows.set(row, (rows.get(row) ?? 0) + 1)
    columns.set(column, (columns.get(column) ?? 0) + 1)
  }
  return {
    get: (rowId, columnId) => cells.get(rowId)?.get(columnId) ?? 0,
    row: (rowId) => rows.get(rowId) ?? 0,
    column: (columnId) => columns.get(columnId) ?? 0,
    max,
    total: items.length,
  }
}
