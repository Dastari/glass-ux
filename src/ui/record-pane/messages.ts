import { defineMessages } from "../../lib/i18n/catalog.js"

/** RecordPane's English wording. Translate it with a language pack or `labels`. */
export const recordPaneMessages = defineMessages("recordPane", {
  /** The pane's accessible name when the host gives none. */
  record: "Record",
  /** Where the record sits in the current order: "4 of 11". Both numbers arrive formatted. */
  position: ({ position, total }: { position: string; total: string }) => `${position} of ${total}`,
  /** What a step announces: "Record 4 of 11". Both numbers arrive formatted. */
  stepped: ({ position, total }: { position: string; total: string }) => `Record ${position} of ${total}`,
  /** The open record is not in the current order (an edit moved it out of the view). */
  notInOrder: "Not in this view",
  previous: "Previous record",
  next: "Next record",
  /** Opens the record on its own page. */
  expand: "Open full record",
  close: "Close record",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    recordPane: typeof recordPaneMessages.defaults
  }
}

/** RecordPane's messages, as `labels` takes them. */
export type RecordPaneMessages = typeof recordPaneMessages.defaults
