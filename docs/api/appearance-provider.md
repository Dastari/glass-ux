# AppearanceProvider

Provide persisted appearance preferences and synchronize theme, palette, density, motion and typography with the document. With `configureAppearance({ themeColor: true })` it also keeps the browser's `theme-color` the colour of the page. Also installs the pointer light for lit glass (`installPointerLight`) and the shared shimmer beat (`installShimmerSync`).

`import { AppearanceProvider } from "glass-ux/appearance"`

[Live examples](https://dastari.github.io/glass-ux/components/appearance-provider)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | yes | — | The content or component slots rendered inside the component. |
