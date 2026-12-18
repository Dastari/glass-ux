# Dock

The strip of open windows, grouped by scope when a `WindowScopeProvider` is present.
Supports docking on the bottom, top, left or right edge, or floating over the workspace
with a draggable move handle. Clicking an item focuses, restores or minimises its window;
a middle click closes it; right-clicking opens window and dock actions. Renders nothing
while no windows are open unless `reserveSpace` is true.

`import { Dock } from "glass-ux/windows"`

[Live examples](https://dastari.github.io/glass-ux/components/dock)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| arrangementMenu | `import("react").ReactNode` | See type | no | — | Workspace's layout menu, separate from the dock position handle. |
| floatingPosition | `DockCoordinates \| null \| undefined` | See type | no | — | Position of the floating dock inside the workspace stage (CSS pixels from the stage's top-left). |
| onFloatingPositionChange | `((position: DockCoordinates) => void) \| undefined` | See type | no | — | Called when the person moves the floating dock with the move handle. |
| onOpenSwitcher | `(() => void) \| undefined` | See type | no | — | Called when the person presses the "All windows" button; open the `WindowSwitcher` here. The button is shown only when this is supplied. |
| onPositionChange | `((position: DockPosition) => void) \| undefined` | See type | no | — | Called when the person drags the dock to an edge or chooses a new position from the dock menu. |
| position | `DockPosition \| undefined` | "top", "bottom", "left", "right", "floating" | no | "bottom" | Where the dock sits: attached to a workspace edge or floating freely over the stage (default `"bottom"`). |
| reserveSpace | `boolean \| undefined` | false, true | no | false | Keep the dock rendered and its space reserved even when no windows are open (default `false`). |
| showMoveHandle | `boolean \| undefined` | false, true | no | — | Show the dock's move handle. Defaults to `true` when `position` is `"floating"` or when `onPositionChange` is provided, and `false` otherwise. |
| stageRef | `RefObject<HTMLDivElement \| null> \| undefined` | See type | no | — | The workspace stage element that bounds the floating dock and edge-docking drop zones. |
