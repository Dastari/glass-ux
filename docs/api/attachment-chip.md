# AttachmentChip

An attachment in the composer: square thumbnail card for image previews, or compact chip with type glyph, name, size/progress and remove.

`import { AttachmentChip } from "glass-ux/ai"`

[Live examples](https://dastari.github.io/glass-ux/components/attachment-chip)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| attachment | `AiAttachment` | See type | yes | — | The attachment identifier, label, media type and availability. |
| layout | `"auto" \| "card" \| "chip" \| undefined` | "auto", "card", "chip" | no | "auto" | `"auto"` (default) shows a square thumbnail card for image previews and a compact chip for files. |
| onPreview | `(() => void) \| undefined` | See type | no | — | Called when the attachment preview is clicked. |
| onRemove | `(() => void) \| undefined` | See type | no | — | Called when the remove button is pressed; without it the chip has no remove button. |
