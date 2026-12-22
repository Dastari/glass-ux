# AppShell

Compose application navigation, a top bar and a workspace, with optional section drawer, inspector and phone navigation.

`import { AppShell } from "glass-ux/shell"`

[Live examples](https://dastari.github.io/glass-ux/components/app-shell)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| brand | `ReactNode` | See type | yes | — | Top-left corner, above the rail: the product mark (ShellBrand). |
| children | `ReactNode` | See type | yes | — | The workspace: normally <Workspace primary={<Outlet />} />. |
| className | `string \| undefined` | See type | no | — | Shell root class. Set --shell-gutter here to override the page gutter at the outer edges. Safe areas and focus room still apply. |
| contentAs | `"div" \| "main" \| undefined` | "div", "main" | no | "main" | Workspace element. Use div when embedding a shell inside an existing main landmark. |
| drawer | `ReactNode` | See type | no | — | The current section's navigation (SectionDrawer). Optional per section. |
| drawerShortcut | `string \| undefined` | See type | no | "mod+b" | Toggle the drawer from the keyboard. Default mod+b. |
| drawerSurface | `DrawerSurface \| undefined` | "canvas", "surface" | no | "surface" | How the docked desktop drawer sits on the shell. `"surface"` (default): elevated glass/flat panel card. `"canvas"`: directly on the ambient canvas with no outer card border, shadow or corner radius, separated from the rail by a soft leading divider and with no trailing border. Below desktop width (`< 64rem`), the mobile/tablet overlay sheet always keeps its elevated surface. |
| focusRegions | `boolean \| undefined` | false, true | no | false | F6 and Shift+F6 move between the top bar, rail, section drawer, workspace, inspector and phone navigation, so a keyboard user can leave an editor where Tab belongs to the content. Mark panes of your own inside the workspace with `data-focus-region`. See `useFocusRegions`. |
| inspector | `ReactNode` | See type | no | — | Context pane (Inspector), docked beside the workspace on wide screens. |
| inspectorDefault | `"wide" \| "closed" \| undefined` | "wide", "closed" | no | "wide" | Whether the inspector starts open before the person has chosen. `wide`: open at 120rem (1920px) and wider, closed below. `closed`: closed at every width. Their stored choice, from `InspectorToggle` or the pane's close button, always wins over this. |
| phoneTopBar | `boolean \| undefined` | false, true | no | true | Keep the top bar on phones. Set `false` when the screens carry a `PhoneNavBar`: below 48rem the top bar gives its row to the workspace and the PhoneNavBar takes the top safe area. The top bar's own controls (search, account, the drawer toggle) then need a place in the TabBar's More sheet or on a screen. |
| rail | `ReactNode` | See type | yes | — | L1 navigation (Rail). |
| tabBar | `ReactNode` | See type | no | — | Phone navigation: a TabBar, or a TabBar.Dock with a round control beside it. A page replaces or hides it with `TabBar.Override`, and the workspace keeps clear of what is shown. |
| topBar | `ReactNode` | See type | yes | — | The top bar (TopBar). |
