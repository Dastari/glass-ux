# MessengerLayout

Adaptive three-region instant messaging shell: conversation rail on the start edge,
active thread stage in the centre, and an optional details inspector on the end edge.
Below `50rem` it collapses cleanly into single-pane mobile drill-down (`list` ↔ `thread`),
and below `68rem` the details panel opens as an end-edge `Sheet` so the transcript never
gets squeezed.

`import { MessengerLayout } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/messenger-layout)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Optional accessible label for the messenger landmark. |
| details | `ReactNode` | See type | no | — | Optional conversation details / info inspector (end pane on wide screens, sheet on narrow). |
| detailsOpen | `boolean \| undefined` | false, true | no | false | Whether the details pane / sheet is open. |
| detailsTitle | `string \| undefined` | See type | no | — | Title shown in the mobile details sheet header. Defaults to localized "Details". |
| hasActiveConversation | `boolean \| undefined` | false, true | no | true | Whether a conversation is currently open; controls single-pane drill-down on narrow containers. |
| list | `ReactNode` | See type | yes | — | Conversation list rail (start pane). |
| onDetailsOpenChange | `((open: boolean) => void) \| undefined` | See type | no | — | Called when the details sheet requests closing. |
| presentation | `"auto" \| "framed" \| "fullscreen" \| undefined` | "auto", "framed", "fullscreen" | no | "auto" | Default auto selects a screen-wide conversation on a phone, including a sole-child Surface wrapper. |
| thread | `ReactNode` | See type | yes | — | Active thread stage (header, transcript, composer) or empty state. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
