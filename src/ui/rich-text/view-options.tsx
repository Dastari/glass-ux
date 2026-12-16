import { richTextMessages } from "./messages.js"
import { IconCode, IconEye } from "../../icons/generated/icons.js";
import type { SegmentedOption } from "../segmented/index.js";

/** Shared presentation choices; Segmented owns their adaptive labels and keyboard behaviour. */
export function richTextViews(
  messages: typeof richTextMessages.defaults,
  source: "markdown" | "html" = "markdown",
): SegmentedOption<"visual" | "markdown" | "html">[] {
  return [
    { value: "visual", label: messages.visual, icon: <IconEye /> },
    source === "html"
      ? { value: "html", label: messages.html, icon: <IconCode /> }
      : { value: "markdown", label: messages.markdown, icon: <IconCode /> },
  ];
}
