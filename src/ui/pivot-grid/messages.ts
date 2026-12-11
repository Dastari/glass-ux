import { defineMessages } from "../../lib/i18n/catalog.js"

/** PivotGrid's English wording. Translate it with a language pack or `labels`. */
export const pivotGridMessages = defineMessages("pivotGrid", {
  /** The heading of the totals row and column. */
  total: "Total",
  /** A cell's accessible name: "Harbour Depot, Logged: 3 work orders". */
  cell: ({ row, column, value }: { row: string; column: string; value: string }) => `${row}, ${column}: ${value}`,
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    pivotGrid: typeof pivotGridMessages.defaults
  }
}

/** PivotGrid's messages, as `labels` takes them. */
export type PivotGridMessages = typeof pivotGridMessages.defaults
