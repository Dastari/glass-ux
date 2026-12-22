# PullRefreshIndicator

Draws a pull's progress, the refresh and a failure with Try again, over the top of the scroll
container so nothing in it moves. Render it beside the container, in the same positioned
box. Under reduced motion a progress line takes the place of the travelling circle.

`import { PullRefreshIndicator } from "glass-ux/pull-refresh"`

[Live examples](https://dastari.github.io/glass-ux/components/pull-refresh-indicator)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| pull | `PullRefreshState` | See type | yes | — | What `usePullRefresh` returned. |
