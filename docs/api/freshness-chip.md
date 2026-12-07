# FreshnessChip

Compact header/status freshness indicator combining a status dot with a live ticking
relative timestamp ("● Updated 2 h ago").

`import { FreshnessChip } from "glass-ux/badge"`

[Live examples](https://dastari.github.io/glass-ux/components/freshness-chip)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| at | `string \| number \| Date \| null \| undefined` | See type | yes | — | Timestamp of the latest sync or calculation; ticks on the shared clock with an absolute tooltip. |
| label | `ReactNode` | See type | no | — | Leading word before the relative time. Defaults to localized `"Updated"`; pass `null` or `""` for time only. |
| size | `BadgeSize \| undefined` | "sm", "md" | no | "sm" | Chip height and text scale. Default: `"sm"`. |
| status | `StatusKind \| undefined` | "warning", "error", "online", "offline", "installing", "maintenance", "connecting", "live" | no | "online" | Operational status dot shown before the text. Default: `"online"` (solid green dot); use `"live"` for pulsing. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLSpanElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
