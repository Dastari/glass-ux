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
  textStyles: "Text styles",
  font: "Font",
  fontButton: (font: string) => `Font: ${font}`,
  fontDefault: "Default",
  fontSans: "Sans serif",
  fontSerif: "Serif",
  fontMono: "Monospace",
  fontSize: "Font size",
  fontSizeButton: (size: string) => `Font size: ${size}`,
  sizeSmall: "Small",
  sizeNormal: "Normal",
  sizeLarge: "Large",
  sizeHuge: "Huge",
  textColour: "Text colour",
  textColourButton: (colour: string) => `Text colour: ${colour}`,
  highlightColour: "Highlight colour",
  highlightColourButton: (colour: string) => `Highlight colour: ${colour}`,
  automatic: "Automatic",
  none: "None",
  customColour: "Custom colour",
  swatchBlack: "Black",
  swatchGrey: "Grey",
  swatchRed: "Red",
  swatchOrange: "Orange",
  swatchAmber: "Amber",
  swatchYellow: "Yellow",
  swatchGreen: "Green",
  swatchTeal: "Teal",
  swatchBlue: "Blue",
  swatchPurple: "Purple",
  swatchPink: "Pink",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    richTextHtml: typeof richTextHtmlMessages.defaults
  }
}
