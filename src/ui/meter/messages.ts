import { defineMessages, resolveMessages } from "../../lib/i18n/index.js"
import { getLocale } from "../../lib/locale/locale.js"

/** English defaults for meter: the reading as spoken once it crosses a threshold. */
export const meterMessages = defineMessages("meter", {
  /** Past the warning threshold of a level where more is worse: "212 GB of 256 GB, high". */
  readingHigh: ({ reading }: { reading: string }) => `${reading}, high`,
  /** Past the danger threshold of a level where more is worse. */
  readingVeryHigh: ({ reading }: { reading: string }) => `${reading}, very high`,
  /** Under the warning threshold of a level where less is worse: "12%, low". */
  readingLow: ({ reading }: { reading: string }) => `${reading}, low`,
  /** Under the danger threshold of a level where less is worse. */
  readingVeryLow: ({ reading }: { reading: string }) => `${reading}, very low`,
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    meter: typeof meterMessages.defaults
  }
}

/** Resolve meter wording outside React; pass the component's locale. */
export function getMeterMessages(locale = getLocale()): typeof meterMessages.defaults {
  return resolveMessages(meterMessages.namespace, meterMessages.defaults, locale)
}
