# PivotGrid

Two fields across, one value in each cell: work by site and stage, people by certificate.
The grid owns the axes, totals, focus and keyboard; the host owns each cell's content. Counts
shade by `weight`, statuses fill by `tone`.

It is an ARIA grid with one tab stop. The arrow keys move between cells, Home and End go to the
start and end of the row (with Ctrl, of the grid), and Enter, Space or a click activates a
cell. Row and column headings stay in view while it scrolls. Draw it inside a Panel body.

`import { PivotGrid } from "glass-ux/pivot-grid"`

[Live examples](https://dastari.github.io/glass-ux/components/pivot-grid)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Names the grid. |
| aria-labelledby | `string \| undefined` | See type | no | — | IDs of elements that name the grid, in place of `aria-label`. |
| cell | `(rowId: string, columnId: string) => PivotGridCell` | See type | yes | — | The cell where a row and a column meet. Called for every cell on each render, so keep it cheap (see `pivotCounts`). |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| columns | `readonly PivotAxisItem[]` | See type | yes | — | The columns, in reading order. |
| columnTotal | `((columnId: string) => ReactNode) \| undefined` | See type | no | — | A column's total, in a row after the last. Leave out for no totals row. |
| corner | `ReactNode` | See type | no | — | The top start corner: name the two fields ("Site / Stage"). |
| grandTotal | `ReactNode` | See type | no | — | The total of everything, where the totals row and column meet. |
| labels | `Partial<{ total: string; cell: ({ row, column, value }: { row: string; column: string; value: string; }) => string; }> \| undefined` | See type | no | — | Replaces built-in wording. |
| locale | `string \| undefined` | See type | no | — | The locale of built-in wording. Default: the app's. |
| onActivate | `((rowId: string, columnId: string) => void) \| undefined` | See type | no | — | Called when a cell that is not `empty` is clicked or receives Enter or Space: usually, narrow the collection to that row's and column's values and show the rows. |
| rows | `readonly PivotAxisItem[]` | See type | yes | — | The rows, top to bottom. |
| rowTotal | `((rowId: string) => ReactNode) \| undefined` | See type | no | — | A row's total, in a column after the last. Leave out for no totals column. |
