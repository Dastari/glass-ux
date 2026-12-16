import { defineMessages } from "../../lib/i18n/index.js"

/** English defaults for richTextHtml: the HTML format's own words, loaded with its editor. */
export const richTextHtmlMessages = defineMessages("richTextHtml", {
  keptFormatting: "Original formatting",
  editAsText: "Edit as text",
  editAsTextHint: "Make this editable. Tables, colours and layout the editor cannot show are lost.",
  removeKept: "Remove this content",
  keptPreview: "Preview of content kept with its original formatting",
  imageNotShown: "Image not shown",
  imageNotShownNamed: (alt: string) => `Image not shown: ${alt}`,
  imageOptions: "Image options",
  altText: "Alternative text",
  describeImage: "Describe this image",
  decorativeImage: "Decorative image",
  imageAlignment: "Alignment",
  alignInline: "Inline",
  alignStart: "Start",
  alignCenter: "Centre",
  alignEnd: "End",
  imageWidth: "Width",
  pixels: "px",
  originalSize: "Original size",
  resizeImage: "Resize image",
  replaceImage: "Replace",
  replaceImageFile: "Choose replacement image",
  removeImage: "Remove",
  imageNotReplaced: "Image not replaced",
  replaceImageInvalid: "The uploaded file must be an image with a safe URL",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    richTextHtml: typeof richTextHtmlMessages.defaults
  }
}
