import { defineMessages, resolveMessages } from "../../lib/i18n/index.js"
import { getLocale } from "../../lib/locale/locale.js"

/** English defaults for richText. */
export const richTextMessages = defineMessages("richText", {
  invalidLink: "Use an https://, http://, mailto:, tel: or relative link",
  unsafeAttachment: "The uploaded file needs a safe HTTP(S) or relative URL",
  attachmentError: "The file could not be attached. Try again.",
  fileNotAttached: "File not attached",
  textFormatting: "Text formatting",
  paragraph: "Paragraph",
  blockStyle: (style: string) => `Block style: ${style}`,
  bold: "Bold",
  b: "B",
  italic: "Italic",
  inlineCode: "Inline code",
  strikethrough: "Strikethrough",
  s: "S",
  bulletList: "Bullet list",
  numberedList: "Numbered list",
  taskList: "Task list",
  editLink: "Edit link",
  link: "Link",
  linkAddress: "Link address",
  httpsExampleCom: "https://example.com",
  applyLink: "Apply link",
  openLink: "Open link",
  removeLink: "Remove link",
  undo: "Undo",
  redo: "Redo",
  attachFile: "Attach file",
  fileAttachment: "File attachment",
  writeADocument: "Write a document…",
  documentView: "Document view",
  loadingFormatting: "Loading formatting",
  loadingDocumentView: "Loading document view",
  documentTooLong: (maximum: string) => `Keep the document within ${maximum} characters`,
  documentPlaceholder: "Write a document",
  linkHint: "Use HTTP(S), mailto:, tel:, a relative path, query or #anchor.",
  headingOne: 'Heading 1',
  headingTwo: 'Heading 2',
  headingThree: 'Heading 3',
  quote: 'Quote',
  codeBlock: 'Code block',
  visual: 'Visual',
  markdown: 'Markdown',
  html: "HTML",
  mentions: 'Mentions',
  commands: 'Commands',
  uploadingFile: (name: string) => `Uploading ${name}…`,
  uploadFailed: (name: string, reason: string) => `${name} failed: ${reason}`,
  cancelUpload: "Cancel",
  retryUpload: "Retry",
  removeUpload: "Remove",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    richText: typeof richTextMessages.defaults
  }
}

/** Resolve richText wording outside React; pass the component's locale. */
export function getRichTextMessages(locale = getLocale()): typeof richTextMessages.defaults {
  return resolveMessages(richTextMessages.namespace, richTextMessages.defaults, locale)
}
