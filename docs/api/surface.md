# Surface

A piece of glass. Picks a material from glass.css and a radius role; layout is the
caller's. Prefer Panel for content panes — it adds the header/body/footer slots.

`import { Surface } from "glass-ux/surface"`

[Live examples](https://dastari.github.io/glass-ux/components/surface)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| as | `T \| undefined` | See type | no | — | Semantic element rendered by the polymorphic component. |
| container | `boolean \| undefined` | false, true | no | false | Make this surface a size container so its contents can respond with |
| floating | `boolean \| undefined` | false, true | no | false | This surface floats over scrolling content (a search bar, an action bar). For the `chrome` and `overlay` materials: in Flat it follows the `floatingChrome` appearance, so it can be translucent beside a TabBar, and chrome turns opaque under reduced transparency and increased contrast. Positioning is the caller's. Default false. |
| glass | `"full" \| "solid" \| "reduced" \| undefined` | "full", "solid", "reduced" | no | — | This surface's own material level, for itself and what it contains: `full` (Glass), `reduced` (Frosted) or `solid`. Never more transparent than the page's level, which a person may have chosen: on a Frosted page a `full` surface stays Frosted. Default: the page's. |
| interactive | `boolean \| undefined` | false, true | no | false | Make the surface a pressable list-card / link-card with hover, active press and focus-visible states (for `<Surface as="a" ... interactive>` or `<Surface as="button" ... interactive>`). |
| material | `SurfaceMaterial \| undefined` | "inset", "card", "control", "overlay", "float", "panel", "chrome" | no | "panel" | Shared glass material. Use card for repeated tiles: the panel rim and fill without backdrop blur. |
| padding | `SurfacePadding \| undefined` | "dialog", "none", "compact", "tile", "overlay", "panel" | no | "none" | Semantic padding role. `overlay` is the item-list inset; pair it with `radius="overlay"` so `.fa-item` rows nest. `compact` is the panel inset tightened for dense tool panes (`--inset-panel-compact`): 12px at the default scale under comfortable density and 8px under compact density, so it stays smaller than `panel` (20px, 16px) in both. |
| radius | `SurfaceRadius \| undefined` | "dialog", "none", "control", "tile", "surface", "overlay" | no | "surface" | Semantic corner-radius role. |
| selected | `boolean \| undefined` | false, true | no | false | Highlight an interactive surface as the selected or active card. |
