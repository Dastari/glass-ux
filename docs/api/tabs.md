# Tabs

In-page tabs on Base UI's tabs: `Root` (selected value, controlled or uncontrolled),
`List` (the tab strip from `items`; tabs that do not fit move to a More menu) and
`Panel`. For tabs that are routes, use `TabNav`.

`import { Tabs } from "glass-ux/tabs"`

[Live examples](https://dastari.github.io/glass-ux/components/tabs)

## Tabs.Root



| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| onValueChange | `((value: string) => void) \| undefined` | See type | no | — | Called with the next tab. Write it to the URL when the tab is a place (R6.2). |
| value | `string \| undefined` | See type | no | — | The controlled value. Keep it in application state and update it in the change callback. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |
| render | `React.ReactElement<unknown, string \| React.JSXElementConstructor<any>> \| ComponentRenderFn<HTMLProps, import("@base-ui/react").TabsRootState> \| undefined` | See type | no | — | Allows you to replace the component's HTML element with a different tag, or compose it with another component.  Accepts a `ReactElement` or a function that returns the element to render. |
| style | `React.CSSProperties \| ((state: import("@base-ui/react").TabsRootState) => React.CSSProperties \| undefined) \| undefined` | See type | no | — | Style applied to the element, or a function that returns a style object based on the component's state. |

Also accepts the element’s standard HTML attributes and React DOM events.

## Tabs.List



| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Names the tab list for assistive tech, e.g. "NST-C106 sections". |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| dragType | `string \| undefined` | See type | no | — | What a dragged tab carries. Strips with the same type under one DragDropProvider exchange tabs, and a DropZone with this `accept` anywhere under it takes them as an ordinary drop: `event.item.id` is the value and `event.item.data` is {@link TabDragData}. Each value must be unique under the provider. A strip with no provider above brings its own. |
| items | `TabItem[]` | See type | yes | — | The collection rendered by the component. Stable identifiers preserve selection and keyboard focus. |
| onClose | `((value: string, details: TabCloseDetails) => void) \| undefined` | See type | no | — | A closable tab asks to close: from its close mark, a middle-click, Delete, its context menu or the strip's Close button. Remove it from `items` to close it, or keep it (ask first when it is `unsaved`, R13.7). When the active tab goes, its neighbour is selected, and focus that was on it moves to the tab now in its place. |
| onKeep | `((value: string) => void) \| undefined` | See type | no | — | A `preview` tab should stay: double-clicked, or Keep open in its menu. Clear `preview` in response. |
| onTabMove | `((move: TabMove) => void) \| undefined` | See type | no | — | Makes tabs reorderable: by drag on a pointer that hovers, Shift with the arrow keys (in reading direction), Shift+Home and Shift+End, and Move rows in the context menu, the single-pointer route (WCAG 2.5.7). The strip owns no list: each move reports here, once, on the strip it lands on, and `items` changes when you change it. A keyboard move selects the tab, so it stays visible (R6.6). Dragging is off where nothing hovers (touch). |
| panelId | `((value: string) => string \| undefined) \| undefined` | See type | no | — | The id of a tab's panel when panels render outside `Tabs.Panel`: sets the tab's `aria-controls`. Return undefined for a panel that is not in the document, since the attribute must name an element that exists. |
| ref | `Ref<TabListHandle> \| undefined` | See type | no | — | The strip's handle: {@link TabListHandle}. |
| variant | `TabStripVariant \| undefined` | "underline", "pill" | no | — | Active tab treatment: `"underline"` (default) or `"pill"` (filled accent pill for primary navigation). |
| zoneId | `string \| undefined` | See type | no | — | This strip's id in the drag system, and `from` and `to` in {@link TabMove}. Default generated. |

## Tabs.Panel



| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| (((state: import("@base-ui/react").TabsPanelState) => string \| undefined) & string) \| undefined` | See type | no | — | CSS class applied to the element, or a function that returns a class based on the component's state. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| keepMounted | `boolean \| undefined` | false, true | no | — | Whether to keep the HTML element in the DOM while the panel is hidden. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |
| render | `React.ReactElement<unknown, string \| React.JSXElementConstructor<any>> \| ComponentRenderFn<HTMLProps, import("@base-ui/react").TabsPanelState> \| undefined` | See type | no | — | Allows you to replace the component's HTML element with a different tag, or compose it with another component.  Accepts a `ReactElement` or a function that returns the element to render. |
| style | `React.CSSProperties \| ((state: import("@base-ui/react").TabsPanelState) => React.CSSProperties \| undefined) \| undefined` | See type | no | — | Style applied to the element, or a function that returns a style object based on the component's state. |
| value | `any` | See type | yes | — | The value of the TabPanel. It will be shown when the Tab with the corresponding value is active. |

Also accepts the element’s standard HTML attributes and React DOM events.
