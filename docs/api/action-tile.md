# ActionTile

A compact pressable action or offer tile: label, prominent value, optional inline badge,
and a circular trailing arrow cue. Adapts across palettes, light/dark modes and RTL.

`import { ActionTile } from "glass-ux/action-tile"`

[Live examples](https://dastari.github.io/glass-ux/components/action-tile)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| badge | `ReactNode` | See type | no | — | Optional inline badge or pill beside the trailing arrow ("-24%", "Recommended"). |
| detail | `ReactNode` | See type | no | — | Optional muted secondary line below the value. |
| disabled | `boolean \| undefined` | false, true | no | false | Disables interaction. |
| href | `string \| undefined` | See type | no | — | Link destination. Renders an anchor when provided. |
| icon | `ReactNode` | See type | no | — | Optional leading icon. Pass without a size. |
| label | `ReactNode` | See type | yes | — | Short category or heading line ("Xbox Series X|S", "Pro plan"). |
| numeric | `boolean \| undefined` | false, true | no | false | Tabular figures for prices, counts and percentages. |
| onClick | `MouseEventHandler<HTMLElement> \| undefined` | See type | no | — | Click handler when rendered as a button or alongside `href`. |
| rel | `string \| undefined` | See type | no | — | Link rel (used when `href` is set). |
| render | `ReactElement<Record<string, unknown>, string \| import("react").JSXElementConstructor<any>> \| undefined` | See type | no | — | Router-owned link element, cloned with the tile's classes and interaction props. |
| target | `string \| undefined` | See type | no | — | Link target (used when `href` is set). |
| tone | `ActionTileTone \| undefined` | "neutral", "accent", "success", "warning", "danger", "info" | no | "neutral" | Surface emphasis. `neutral` uses the control fill; `accent` uses the palette gradient. Default: `"neutral"`. |
| trailingIcon | `ReactNode` | See type | no | — | Trailing cue inside the circular well. Defaults to a directional arrow; pass `null` to omit. |
| value | `ReactNode` | See type | yes | — | Prominent headline figure or action title ("€60.99", "Test a build"). |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
