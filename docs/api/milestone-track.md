# MilestoneTrack

A continuous progress track annotated with proportional milestone segments, staggered threshold
labels, optional phase ranges, and tethered entity markers with collision-avoiding stems.

`import { MilestoneTrack } from "glass-ux/milestone-track"`

[Live examples](https://dastari.github.io/glass-ux/components/milestone-track)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Accessible name for the progress track. |
| aria-labelledby | `string \| undefined` | See type | no | — | Element id labelling the progress track. |
| fill | `MilestoneTrackFill \| undefined` | "solid", "gradient" | no | "gradient" | Bar fill treatment: `"gradient"` (accent→accent-2) or `"solid"`. Default: `"gradient"`. |
| locale | `string \| undefined` | See type | no | — | Optional BCP 47 locale for default number/percent formatting. |
| markers | `readonly MilestoneMarker[] \| undefined` | See type | no | [] | Optional entity pins tethered above the track with collision-avoiding stems. |
| max | `number \| undefined` | See type | no | 100 | Upper bound of the track. Default: `100`. |
| milestones | `readonly MilestoneSegment[]` | See type | yes | — | Ordered milestones along the track. |
| ranges | `readonly MilestoneRange[] \| undefined` | See type | no | [] | Optional range captions spanning between thresholds beneath the track. |
| tone | `MilestoneTrackTone \| undefined` | "accent", "success", "warning", "danger", "info" | no | "accent" | Visual tone of the bar and reached dots. Default: `"accent"`. |
| value | `number` | See type | yes | — | Current primary progress value along 0..max. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
