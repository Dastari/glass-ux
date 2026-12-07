# MessageList

Chronological instant messaging transcript with automatic sender-burst clustering,
floating glass date pills, unread divider, shared-inbox outgoing attribution, smart
bottom-pinning with jump-to-latest pill, scroll-anchored top pagination, in-thread
search, lazy `Lightbox` image viewing, drag-and-drop file drop zone, and `TypingIndicator`.

`import { MessageList } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/message-list)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| burstWindowMs | `number \| undefined` | See type | no | — | Burst clustering window in milliseconds. Default 5 minutes. |
| currentUserId | `string \| undefined` | See type | no | — | Signed-in user ID. Outgoing messages with a different `sender.id` show sender attribution above the burst. |
| empty | `ReactNode` | See type | no | — | Initial empty state when the conversation has no messages. |
| hasEarlier | `boolean \| undefined` | false, true | no | false | Whether older messages are available to load. |
| loading | `boolean \| undefined` | false, true | no | false | Loading state renders `MessageListSkeleton`. |
| loadingEarlier | `boolean \| undefined` | false, true | no | false | Whether earlier messages are currently loading. |
| messageActions | `readonly MessageAction[] \| ((message: MessageItem) => readonly MessageAction[]) \| undefined` | See type | no | — | Additional per-message actions for hover menu, context menu, and touch sheet. |
| messages | `readonly MessageItem[]` | See type | yes | — | Messages in chronological order (oldest first). |
| now | `Date \| undefined` | See type | no | — | Reference clock used to format "Today" / "Yesterday" dividers. |
| onDelete | `((message: MessageItem) => void) \| undefined` | See type | no | — | Delete a message. |
| onDiscard | `((message: MessageItem) => void) \| undefined` | See type | no | — | Discard a failed message. |
| onDropFiles | `((files: readonly File[]) => void) \| undefined` | See type | no | — | Drag-and-drop file handler over the transcript area. |
| onEdit | `((message: MessageItem) => void) \| undefined` | See type | no | — | Edit a message. |
| onLoadEarlier | `(() => void) \| undefined` | See type | no | — | Called to load older history above the current transcript; scroll position is preserved automatically. |
| onOpenAttachment | `((attachment: MessageAttachment, message: MessageItem) => void) \| undefined` | See type | no | — | Open a non-image attachment (images open in `Lightbox` by default when no custom handler overrides). |
| onPin | `((message: MessageItem) => void) \| undefined` | See type | no | — | Pin or unpin a message. |
| onReply | `((message: MessageItem) => void) \| undefined` | See type | no | — | Reply to a message. |
| onRetry | `((message: MessageItem) => void) \| undefined` | See type | no | — | Retry sending a failed message. |
| onSearchOpenChange | `((open: boolean) => void) \| undefined` | See type | no | — | Called when the in-thread search bar opens or closes. |
| onToggleReaction | `((message: MessageItem, emoji: string) => void) \| undefined` | See type | no | — | Toggle an emoji reaction on a message. |
| quickReactions | `readonly string[] \| undefined` | See type | no | — | Quick tapback emoji offered in bubble action bars and touch sheets. |
| searchOpen | `boolean \| undefined` | false, true | no | — | Controlled open state of the in-thread search bar. |
| showAvatars | `boolean \| undefined` | false, true | no | true | Show sender avatar next to incoming bursts. Default true. |
| showIncomingSender | `boolean \| undefined` | false, true | no | — | Always show sender captions above incoming bursts (e.g. group threads). Default auto (when > 1 distinct incoming sender). |
| showOutgoingSender | `boolean \| undefined` | false, true | no | — | Always show sender captions above outgoing bursts (e.g. shared team inbox). Default auto (when outgoing sender differs from `currentUserId`). |
| tails | `boolean \| undefined` | false, true | no | false | Render subtle iMessage tails on burst-ending bubbles. Default false (asymmetric rounded corners). |
| typing | `readonly MessagingParticipant[] \| undefined` | See type | no | [] | People currently typing, rendered as a live `TypingIndicator` at the bottom. |
| unreadDividerBeforeId | `string \| null \| undefined` | See type | no | — | Explicit message ID before which to show the "New messages" divider. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
