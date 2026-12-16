import { defineMessages } from "../../lib/i18n/index.js"

/** English defaults for richTextUpload: upload placeholders' words, loaded with the editor. */
export const richTextUploadMessages = defineMessages("richTextUpload", {
  uploadingFile: (name: string) => `Uploading ${name}…`,
  uploadFailed: (name: string, reason: string) => `${name} failed: ${reason}`,
  cancelUpload: "Cancel",
  retryUpload: "Retry",
  removeUpload: "Remove",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    richTextUpload: typeof richTextUploadMessages.defaults
  }
}
