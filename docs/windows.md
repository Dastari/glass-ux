# Window workspaces

`glass-ux/windows` supplies typed window descriptors, a registry, geometry and persistence,
workspace layouts, frames, docks, managed windows and pop-out coordination. Applications
supply window content and the operations it performs. Device protocols and business tools
belong to the host.

Define a stable descriptor with a window type, subject and serializable parameters, then
register the corresponding content component. Use stable identities so repeated actions
focus the existing window instead of opening duplicates. Keep credentials and live backend
objects out of persisted descriptors.

Mount the workspace inside a bounded shell. Tiled, floating and maximised layouts use the
same entries. Tiled windows sit in columns beside the routed primary view; on a page that is
entirely windows (a dashboard), `reservePrimary={false}` lets them fill the stage and shows the
primary view only once none is tiled. `tileOrder` lists window ids in their preferred order
from the start of the stage, so a window closed and reopened returns to its place. Floating or
snapped windows can return to a tiled column from the title-bar tile button, the title-bar or
dock context menu, the snap bar, or `Ctrl+Alt+T`. The workspace dock can sit on any edge
(`bottom`, `top`, `left`, `right`) or float over the stage with a draggable move handle, and
`dockReserveSpace` keeps its edge track reserved even when no windows are open. Window frames
expose status, activity, progress and standard controls; applications render their task, editor
or conversation inside those frames. A close guard can ask the user to resolve unsaved work
before the entry closes.

Every managed window offers Pop out and Full screen in its app bar; a window kind turns
either off with `popout: false` or `fullscreen: false`. Full screen puts the window's frame
in full screen with the browser's Fullscreen API: the app bar and status bar go, the body
fills the screen and popups open inside it. Content reads `useWindow().fullscreen` to draw
its own floating tools (and, for a remote session, to lock the keyboard), and
`useWindow().exitFullscreen()` offers a way out besides Esc. Your own portals can follow it
with `container={popupContainer()}`.

A `VideoPlayer` in a window takes `fill` and `viewModes={["fullscreen", "pip"]}`: the window owns
position and size, so the player's own maximised and mini-player modes stay out. See the
[media player guide](components/media-player.md#in-a-managed-window).

Persist only when the product calls for it. `windowStorageKey(userId, namespace)` gives
the host control over both application and user scope. Pop-out works without storage too:
give the manager a `channelName` (per tab, if each tab has its own windows) and a
`popoutUrl`, and the pop-out route's manager (`role: "popout"`, same channel) asks the
workspace for its windows when it connects. Restore through the registry so
unknown window types can be handled deliberately after upgrades.

Inside one window, use [PaneLayout](components/pane-layout.md) for docked panels. It remembers its
layout per window kind through the same storage scope as SplitPane, and it does not import the
window manager. Handing a panel to the window manager or a pop-out remounts it.

The [workspace demo](https://dastari.github.io/glass-ux/components/workspace/) and individual
window component pages include complete examples and API tables. The TypeDoc reference
also lists store operations, registry contracts, geometry helpers and descriptor types.

## Arrange windows

The desktop dock offers **Arrange windows** when a tile is open. Auto follows the viewport.
Side by side uses up to three columns when they fit. Stacked keeps one column for tiles,
beside the primary view when reserved. All three respect `maxColumns` and minimum widths.
Narrowing the stage keeps the preferred layout for when it widens again.

Move to first position changes tile order while preserving mounted windows. Reset split
sizes restores the default widths for two and three columns. Dock placement is independent.
With a manager `storageKey`, uncontrolled choices persist under its `:tiles` suffix.
Supply `arrangement` and `onArrangementChange` or `tileOrder` and `onTileOrderChange` to
control either choice. A controlled value without its callback is read-only.
