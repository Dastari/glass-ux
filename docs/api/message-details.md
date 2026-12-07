# MessageDetails

Conversation details inspector for the end pane of `MessengerLayout` (or a mobile `Sheet`):
participant identity, quick actions, routing metadata, member roster, shared media grid,
and shared files list.

`import { MessageDetails } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/message-details)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| avatarSrc | `string \| undefined` | See type | no | — | Explicit avatar override when `participants` is omitted. |
| channel | `MessagingChannel \| undefined` | See type | no | — | Active channel badge. |
| footer | `ReactNode` | See type | no | — | Extra custom sections rendered at the bottom of the inspector. |
| metadata | `readonly MessageDetailRow[] \| undefined` | See type | no | [] | Key-value metadata rows (e.g. phone number, routing status). |
| onOpenAttachment | `((attachment: MessageAttachment) => void) \| undefined` | See type | no | — | Invoked when a shared media thumbnail or file row is clicked. |
| participants | `readonly MessagingParticipant[] \| undefined` | See type | no | [] | Participants in the conversation. |
| quickActions | `ReactNode` | See type | no | — | Quick action buttons rendered directly below the profile header (e.g. Mute, Search, Archive). |
| sharedFiles | `readonly MessageAttachment[] \| undefined` | See type | no | [] | Shared files shown as a compact downloadable list. |
| sharedMedia | `readonly MessageAttachment[] \| undefined` | See type | no | [] | Shared images shown as a clickable thumbnail grid. |
| subtitle | `string \| undefined` | See type | no | — | Optional subtitle under the title. |
| title | `string` | See type | yes | — | Conversation or contact title. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
