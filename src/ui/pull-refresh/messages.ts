import { defineMessages } from "../../lib/i18n/index.js"

/** English defaults for pullRefresh. */
export const pullRefreshMessages = defineMessages("pullRefresh", {
  /** The command that does the same as the gesture. */
  refresh: "Refresh",
  /** Announced when a refresh starts. */
  refreshing: "Refreshing",
  /** Announced when it succeeds. */
  refreshed: "Refreshed",
  /** Shown and announced when it fails. */
  failed: "Couldn’t refresh",
  tryAgain: "Try again",
  dismiss: "Dismiss",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    pullRefresh: typeof pullRefreshMessages.defaults
  }
}
