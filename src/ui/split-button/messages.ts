import { defineMessages } from "../../lib/i18n/index.js"

/** English defaults for splitButton. */
export const splitButtonMessages = defineMessages("splitButton", {
  /** The menu half's name when the main action's label is text. */
  moreOptions: (action: string) => `More options for ${action}`,
  /** The menu half's name when the main action has no text label. */
  options: "More options",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    splitButton: typeof splitButtonMessages.defaults
  }
}

/** The SplitButton's wording, for the `labels` prop. */
export type SplitButtonMessages = typeof splitButtonMessages.defaults
