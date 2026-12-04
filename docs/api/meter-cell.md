# MeterCell

A responsive table meter: the reading remains when the narrow cell drops its track. It
takes Meter's thresholds and `tone`; pass `tone="data"` where the column compares levels
in the data colour, and `tone="success"` where a full level is good, such as licence seats.

`import { MeterCell } from "glass-ux/meter-cell"`

[Live examples](https://dastari.github.io/glass-ux/components/meter-cell)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Accessible name when there is no visible label. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| collapseTrack | `boolean \| "sm" \| "md" \| "lg" \| undefined` | false, true, "sm", "md", "lg" | no | true | Hide the meter track when the column narrows so the reading stays legible: `true` / `"md"` (default, below 5.5rem), `"sm"` (below 4.5rem), `"lg"` (below 7.5rem), or `false` to keep the track visible at every width. |
| dangerAt | `number \| undefined` | See type | no | — | Fraction of max where the bar turns danger: default 0.9, or 0.1 with `direction="low-bad"`. |
| description | `string \| undefined` | See type | no | — | Full tooltip breakdown; defaults to the visible reading. |
| direction | `MeterDirection \| undefined` | "high-bad", "low-bad" | no | — | Which way the level goes bad: `high-bad` (default) for disk use or temperature, `low-bad` for battery charge or signal strength, whose warning and danger bands are at the bottom. Past a threshold the spoken reading says so: "212 GB of 256 GB, high", "8%, very low". |
| label | `string` | See type | yes | — | Accessible measurement name. |
| max | `number \| undefined` | See type | no | — | Upper value or visible-item limit, as specified by the type. |
| thresholds | `boolean \| undefined` | false, true | no | — | Show threshold marks and turn warning/danger past them. Defaults to `true` for `neutral` and `data`, and `false` for `success` unless `warningAt`, `dangerAt` or `direction` is set. Pass `false` with `tone="data"` for plain counts (such as licence seats) that have no warning threshold. |
| tone | `"data" \| "success" \| "neutral" \| undefined` | "data", "success", "neutral" | no | — | The bar's colour below the warning threshold. `neutral` (default) keeps a healthy level calm; `data` uses the first data colour (`--chart-1`) where the level is itself the data being compared, such as disk use in a table. Warning and danger apply past their thresholds either way. `success` is green for a level where more is good, such as licence seats all assigned: it has no thresholds, so a full bar stays green, unless you set `warningAt`, `dangerAt` or `direction`. A battery is `tone="success" direction="low-bad"`: green while charged, warning and danger as it runs down. |
| value | `number` | See type | yes | — | The controlled value. Keep it in application state and update it in the change callback. |
| valueText | `string \| undefined` | See type | no | — | The reading, with units: "212 GB of 256 GB". Defaults to the percentage. |
| warningAt | `number \| undefined` | See type | no | — | Fraction of max where the bar turns warning: at or above it (default 0.75), or at or below it with `direction="low-bad"` (default 0.25). |
