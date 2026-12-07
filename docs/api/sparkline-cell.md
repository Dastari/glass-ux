# SparklineCell

The shared Sparkline at row size plus its current value, right-aligned in tabular
figures. The line's accessible name summarises it: now, low and high.

`import { SparklineCell } from "glass-ux/data-table"`

[Live examples](https://dastari.github.io/glass-ux/components/sparkline-cell)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| collapseSparkline | `boolean \| "sm" \| "md" \| "lg" \| undefined` | false, true, "sm", "md", "lg" | no | true | Hide the sparkline graphic when the column narrows so the tabular reading stays legible: `true` / `"md"` (default, below 6rem), `"sm"` (below 4.5rem), `"lg"` (below 8rem), or `false` to keep the sparkline visible at every width. |
| domain | `Domain \| undefined` | See type | no | — | Fixed value range ([0, 100] for percentages). Defaults to the data's range. |
| label | `string` | See type | yes | — | What the series is, e.g. "CPU over the last 20 minutes". |
| tone | `SparklineTone \| undefined` | "data", "neutral", "accent", "success", "warning", "danger", "info" | no | "neutral" | Line colour. Neutral by default so a column of trends reads as texture; use a status tone only while the value is in that state (R3.3), so problems stand out. |
| unit | `string \| undefined` | See type | no | — | Unit after a thin space: "%", "ms". |
| value | `number \| undefined` | See type | no | — | The value printed beside the line (defaults to the last point). |
| values | `readonly number[]` | See type | yes | — | Values rendered by the chart or multi-value control. |
