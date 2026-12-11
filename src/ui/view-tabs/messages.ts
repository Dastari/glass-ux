import { defineMessages } from "../../lib/i18n/catalog.js"

/** ViewTabs' English wording. Translate it with a language pack or `labels`. */
export const viewTabsMessages = defineMessages("viewTabs", {
  /** The read-only name of an exception view's dot while it matches rows. */
  needsAttention: "Needs attention",
  /** The menu button after the tabs: "Overdue view options". */
  options: (view: string) => `${view} view options`,
  /** The same button while the open view has unsaved edits. */
  optionsEdited: (view: string) => `${view} view options, edited`,
  /** Saves the open view's edits into it. */
  saveChanges: (view: string) => `Save changes to ${view}`,
  /** Opens the dialog that names a new view. */
  saveAsNew: "Save as new view…",
  /** Drops the open view's unsaved edits. */
  reset: (view: string) => `Reset ${view}`,
  /** Deletes the open view. */
  remove: (view: string) => `Delete ${view}`,
  /** The title of the dialog that names a new view. */
  saveTitle: "Save view",
  /** Its name field. */
  name: "Name",
  /** Shown when the name is empty. */
  nameRequired: "Enter a name for the view",
  cancel: "Cancel",
  save: "Save",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    viewTabs: typeof viewTabsMessages.defaults
  }
}

/** ViewTabs' messages, as `labels` takes them. */
export type ViewTabsMessages = typeof viewTabsMessages.defaults
