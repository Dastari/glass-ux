# HeroMetric

Intrinsic-height hero KPI readout for dashboard summary headers: overline eyebrow, large
tabular display numeral with optical unit styling, inline subtitle metadata, and an optional
companion stats grid that sits beside the figure when wide and stacks underneath when narrow.

`import { HeroMetric } from "glass-ux/metric"`

[Live examples](https://dastari.github.io/glass-ux/components/hero-metric)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| accent | `HeroMetricAccent \| undefined` | "none", "solid", "gradient" | no | "gradient" | Colour treatment for the display figure: `"gradient"` (accent→accent-2), `"solid"`, or `"none"`. Default: `"gradient"`. |
| eyebrow | `ReactNode` | See type | no | — | Uppercase overline context above the hero figure ("Overall progress · Community-tested"). |
| format | `((value: number) => string) \| undefined` | See type | no | — | Optional custom numeric formatter; defaults to up to one decimal in `locale`. |
| locale | `string \| undefined` | See type | no | — | BCP 47 locale for numeric formatting. |
| stats | `ReactNode` | See type | no | — | Optional trailing stats cluster (such as a `DetailGrid` of `DetailTile`s) placed beside the figure on wide containers. |
| subtitle | `ReactNode` | See type | no | — | Supporting line beneath the hero figure (inline links, badges or status text). |
| unit | `string \| undefined` | See type | no | — | Optional unit rendered optically beside or superscripted next to the value (`"%"`, `"ms"`). |
| value | `string \| number \| null` | See type | yes | — | Prominent display figure (`64.9`, `"Playable"`, or `null` while unknown). |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
