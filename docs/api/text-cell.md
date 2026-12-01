# TextCell

Single-line text that truncates with an ellipsis; the full text appears on hover.

`import { TextCell } from "glass-ux/data-table"`

[Live examples](https://dastari.github.io/glass-ux/components/text-cell)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | yes | — | The content or component slots rendered inside the component. |
| copy | `boolean \| { label?: string; value?: string; } \| undefined` | See type | no | — | A CopyButton after the text, for values people paste elsewhere: serials, MAC addresses, paths. `true` copies the text; give `value` when the text is not what is copied, and `label` to name it ("Copy serial number"; default "Copy"). Its space is kept at rest; it shows while the row is hovered or holds focus, and Tab from the active row reaches it. |
| identifier | `boolean \| undefined` | false, true | no | — | Identifiers (IP addresses, serials, versions): tabular figures (R8.4). |
| muted | `boolean \| undefined` | false, true | no | — | Secondary text in the muted ink. |
