# MessageComposer

Floating Liquid Glass iMessage-style capsule composer with auto-growing input
(no native resize grip), reply/edit banners, inline pre-send notice strip,
staged image/file attachments, paste & drag-drop, emoji insertion, `+` action menu,
channel indicator/switcher, and optional SMS segment counter.

`import { MessageComposer } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/message-composer)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| accept | `string \| undefined` | See type | no | — | Accepted file MIME types or extensions for the file picker. |
| attachments | `readonly MessageComposerAttachment[] \| undefined` | See type | no | [] | Staged attachments shown above the input. |
| autoFocusOnContext | `boolean \| undefined` | false, true | no | true | Auto-focus the input when reply/edit activates. Default true. |
| channel | `MessagingChannel \| undefined` | See type | no | — | Active channel shown in the composer footer (e.g. SMS · +61 400 555 014). |
| channels | `readonly MessagingChannel[] \| undefined` | See type | no | — | Optional list of selectable channels; when > 1, the footer renders a channel switcher menu. |
| defaultValue | `string \| undefined` | See type | no | "" | Initial text value when uncontrolled. |
| disabled | `boolean \| undefined` | false, true | no | false | Disable the entire composer input. |
| disabledReason | `string \| undefined` | See type | no | — | Disable sending and explain why via Tooltip on the Send button. |
| editing | `MessageItem \| null \| undefined` | See type | no | — | Active message being edited; switches the composer into edit mode. |
| footerEnd | `ReactNode` | See type | no | — | Optional custom footer content appended to the end of the footer bar. |
| maxLength | `number \| undefined` | See type | no | — | Optional character cap; shows a localized counter when set. |
| menuActions | `readonly MessageComposerMenuAction[] \| undefined` | See type | no | [] | Extra actions shown in the leading `+` menu (e.g. Templates, Location). |
| notice | `MessageComposerNotice \| null \| undefined` | See type | no | — | Optional inline notice shown inside the composer (e.g. provider disabled warning). |
| onAttachFiles | `((files: readonly File[]) => void) \| undefined` | See type | no | — | Called when files are selected, pasted or dropped. |
| onCancelEdit | `(() => void) \| undefined` | See type | no | — | Called when the user cancels editing. |
| onCancelReply | `(() => void) \| undefined` | See type | no | — | Called when the user dismisses the reply banner. |
| onChannelChange | `((channelId: string) => void) \| undefined` | See type | no | — | Called when the user switches the active channel. |
| onRemoveAttachment | `((attachmentId: string) => void) \| undefined` | See type | no | — | Called when a staged attachment is removed. |
| onSend | `((draft: MessageComposerDraft) => void) \| undefined` | See type | no | — | Called when the user submits the message (Enter or Send button). |
| onValueChange | `((value: string) => void) \| undefined` | See type | no | — | Called whenever the draft text changes. |
| placeholder | `string \| undefined` | See type | no | — | Input placeholder. Defaults to localized "Message". |
| replyTo | `MessageReplyRef \| null \| undefined` | See type | no | — | Active reply-to reference shown as a top banner inside the composer. |
| segmentLength | `number \| undefined` | See type | no | — | Optional SMS segment length (e.g. 160); shows a localized character + segment counter when typing. |
| showEmoji | `boolean \| undefined` | false, true | no | true | Show the emoji picker button inside the capsule. Default true. |
| value | `string \| undefined` | See type | no | — | Controlled text value. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
