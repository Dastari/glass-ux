# MessageHeader

Floating glass thread header displaying the participant identity, channel pill,
responsive back navigation, in-thread search toggle, and details inspector toggle.

`import { MessageHeader } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/message-header)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actions | `ReactNode` | See type | no | — | Additional trailing actions (e.g. call, menu). |
| alwaysShowBack | `boolean \| undefined` | false, true | no | false | Force showing the back button even on wide containers. Default false (auto on narrow). |
| avatarSrc | `string \| undefined` | See type | no | — | Explicit avatar image when `participants` is omitted. |
| channel | `MessagingChannel \| undefined` | See type | no | — | Channel or transport badge (e.g. SMS). |
| detailsOpen | `boolean \| undefined` | false, true | no | false | Whether the details pane is currently open. |
| onBack | `(() => void) \| undefined` | See type | no | — | Back button callback for narrow single-pane navigation. |
| onDetailsToggle | `(() => void) \| undefined` | See type | no | — | Toggle handler for the details/info pane. |
| onSearchToggle | `(() => void) \| undefined` | See type | no | — | Toggle handler for in-thread search. |
| participants | `readonly MessagingParticipant[] \| undefined` | See type | no | — | Conversation participants; renders a single `Avatar` or stacked `AvatarGroup`. |
| searchOpen | `boolean \| undefined` | false, true | no | false | Whether in-thread search is open. |
| subtitle | `ReactNode` | See type | no | — | Optional subtitle (e.g. presence, phone number, or participant summary). |
| title | `string` | See type | yes | — | Contact or group conversation title. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
