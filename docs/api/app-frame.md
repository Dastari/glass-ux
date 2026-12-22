# AppFrame

A full-width TopBar above a Sidebar docked flush under it, with the workspace beside the
sidebar and a TabBar on phones. Give it a definite height (`100dvh` for an application);
the document never scrolls. Docked here, a `variant="sidebar"` Sidebar draws only its
inner-edge divider.

```tsx
<AppFrame storageKey="planner.sidebar" className="h-dvh" topBar={<TopBar scope={…} nav={…} account={…} />} tabBar={<TabBar.Root>…</TabBar.Root>}>
  <Sidebar resizable aria-label="Planner">…<Sidebar.Rail /></Sidebar>
  <SidebarInset>…</SidebarInset>
</AppFrame>
```

`import { AppFrame } from "glass-ux/shell"`

[Live examples](https://dastari.github.io/glass-ux/components/app-frame)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | A Sidebar (normally `variant="sidebar"`) and the SidebarInset beside it. |
| defaultOpen | `boolean \| undefined` | false, true | no | — | Whether the desktop sidebar starts expanded when uncontrolled and nothing is remembered. |
| mobileQuery | `string \| undefined` | See type | no | — | Below this media query the sidebar becomes a sheet from its edge. |
| name | `string \| undefined` | See type | no | — | Names this provider so a SidebarTrigger or `useSidebar(name)` inside a nested provider can reach it. |
| nonce | `string \| undefined` | See type | no | — | Content-Security-Policy nonce for the inline boot script rendered during server rendering. |
| onOpenChange | `((open: boolean, details: SidebarChangeDetails) => void) \| undefined` | See type | no | — | Called with the next desktop state and why it changed (a trigger, the shortcut, the Rail, a drag past the minimum width). Update controlled state here. |
| onOpenMobileChange | `((open: boolean, details: SidebarChangeDetails) => void) \| undefined` | See type | no | — | Called with the next phone sheet state and why: a trigger, a destination chosen in it, or swipe, Esc or the scrim. |
| open | `boolean \| undefined` | false, true | no | — | Whether the desktop sidebar is expanded (controlled). Pair with `onOpenChange`. |
| openMobile | `boolean \| undefined` | false, true | no | — | Whether the phone sheet is open (controlled). Pair with `onOpenMobileChange`. |
| phoneTopBar | `boolean \| undefined` | false, true | no | true | Keep the top bar on phones. Set `false` when the screens carry a `PhoneNavBar`: below 48rem the top bar gives its row to the workspace and the PhoneNavBar takes the top safe area. The top bar's own controls, the sidebar trigger included, then need a place on a screen. |
| shortcut | `string \| false \| undefined` | See type | no | — | The keys that toggle the sidebar from anywhere on the page, or `false` for none. The default is `"mod+b"` (⌘B, Ctrl+B) for a start sidebar and none for an end one. It is ignored while focus is in rich text or a custom text box, where Ctrl+B means bold. Triggers show it in their tooltips and `aria-keyshortcuts`. Nested sidebars that share it: the innermost whose provider holds focus takes it, else the outermost. |
| sidebarTrigger | `boolean \| undefined` | false, true | no | true | Put a SidebarTrigger at the start of the TopBar, at every width: it collapses and expands the docked sidebar and opens the phone sheet. |
| storageKey | `string \| undefined` | See type | no | — | Remember the open state, the dragged width and the open groups under this localStorage key, so they survive a reload without a flash. Inside a storage scope (a window body) the scope is appended. Absent: nothing persists. |
| tabBar | `ReactNode` | See type | no | — | Phone navigation (a TabBar, or a TabBar.Dock). Below 48rem it floats over the bottom of the frame, and the workspace reserves its height at the end so the last content scrolls clear of it. Hidden at wider widths, where the sidebar carries the navigation. A page replaces or hides it with `TabBar.Override`. |
| topBar | `ReactNode` | See type | yes | — | The TopBar, across the full width above the sidebar. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
