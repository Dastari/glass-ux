# Workspace

The windowed workspace: the routed `primary` view plus every open window from the
enclosing `WindowManagerProvider`, tiled, floating or maximised, with the dock. On phones
the focused window covers the screen and a switcher lists the rest. Reports its size to the
manager so new windows are placed inside it.

`import { Workspace } from "glass-ux/windows"`

[Live examples](https://dastari.github.io/glass-ux/components/workspace)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| arrangement | `"auto" \| "stacked" \| "side-by-side" \| undefined` | "auto", "stacked", "side-by-side" | no | — | Controlled layout preference. Side by side uses up to three columns where space permits. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultDockPosition | `DockPosition \| undefined` | "top", "bottom", "left", "right", "floating" | no | "bottom" | Initial dock placement when uncontrolled (default `"bottom"`). |
| dock | `boolean \| undefined` | false, true | no | true | Show the dock of open windows (default true). |
| dockPosition | `DockPosition \| undefined` | "top", "bottom", "left", "right", "floating" | no | — | Controlled dock placement (`"bottom"`, `"top"`, `"left"`, `"right"`, or `"floating"`). |
| dockReserveSpace | `boolean \| undefined` | false, true | no | false | Keep the dock track space reserved even while no windows are open (default `false`), so opening the first window or closing the last never shifts the primary workspace. |
| maxColumns | `1 \| 2 \| 3 \| undefined` | 1, 2, 3 | no | — | Maximum tiled columns (including the primary view when `reservePrimary` is true). When omitted, the viewport and stage width choose 1, 2 or 3 columns; pass `3` to allow three columns whenever the stage is wide enough. |
| onArrangementChange | `((value: "auto" \| "side-by-side" \| "stacked") => void) \| undefined` | See type | no | — | Called when a layout is chosen in the dock. |
| onDockPositionChange | `((position: DockPosition) => void) \| undefined` | See type | no | — | Called when the person repositions the dock (via drag handle or dock menu). |
| onTileOrderChange | `((ids: readonly string[]) => void) \| undefined` | See type | no | — | Called when moving a tile to the front. Supply with tileOrder for controlled ordering. |
| primary | `ReactNode` | See type | yes | — | The routed view. Render EntityHeader, WindowFrame.Body and WindowFrame.StatusBar. |
| primaryLabel | `string` | See type | yes | — | Accessible name for the primary window, normally the entity or page title. |
| reservePrimary | `boolean \| undefined` | false, true | no | true | Keep a column for the primary view beside tiled windows (default true). When false, tiled windows fill the stage and the primary view shows only while none is tiled: for a page that is entirely windows, such as a dashboard. Phone sheets are unchanged. |
| scopes | `WindowScopes \| undefined` | See type | no | — | The tenant scope the user is in and how to draw one (R14.4). Windows from another scope show its chip in their app bar, and the dock groups windows by scope. Omit for a product without scopes. |
| sheetPresentation | `"auto" \| "framed" \| "fullscreen" \| undefined` | "auto", "framed", "fullscreen" | no | "auto" | Window frame treatment for sheets. Auto drops the rim and shadow on touch phones. Desktop windows keep their frames. |
| shortcuts | `boolean \| Partial<WorkspaceShortcutIds> \| undefined` | See type | no | true | Built-in window keyboard shortcuts (`Ctrl+Alt+Arrow*`). Default `true`: registers with an enclosing `KeymapProvider` (using `WORKSPACE_SHORTCUT_IDS`) so they can be rebound, unbound and listed in help, or falls back to a `window` keydown listener when no provider is above. Pass an object to override the command ids, or `false` to disable them. |
| tileOrder | `readonly string[] \| undefined` | See type | no | — | Preferred order of tiled windows by id, from the start of the stage; unlisted windows follow in the order they were opened. A window closed and reopened returns to its place. Floating windows and the dock are unaffected. |
