# MessageBubble

An iMessage-style instant messaging bubble with burst-aware asymmetric corner radii,
optional corner tail, reply quotes, media/file attachments, link previews, overlapping
tapback reactions, anchored failure recovery, and unified hover/context/sheet action menus.

`import { MessageBubble } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/message-bubble)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actions | `readonly MessageAction[] \| undefined` | See type | no | [] | Extra actions appended to the hover menu, right-click context menu, and touch action sheet. |
| highlighted | `boolean \| undefined` | false, true | no | false | Highlight this bubble (e.g. after jumping to a replied-to or searched message). |
| highlightQuery | `string \| undefined` | See type | no | "" | Search term to highlight inside the message body. |
| message | `MessageItem` | See type | yes | — | Message data to render. |
| onDelete | `((message: MessageItem) => void) \| undefined` | See type | no | — | Delete this message. |
| onDiscard | `((message: MessageItem) => void) \| undefined` | See type | no | — | Discard a failed message. |
| onEdit | `((message: MessageItem) => void) \| undefined` | See type | no | — | Edit this message. |
| onJumpToMessage | `((messageId: string) => void) \| undefined` | See type | no | — | Jump to the referenced message when clicking a reply quote. |
| onOpenAttachment | `((attachment: MessageAttachment, message: MessageItem) => void) \| undefined` | See type | no | — | Open an image attachment (e.g. in `Lightbox`). |
| onPin | `((message: MessageItem) => void) \| undefined` | See type | no | — | Pin or unpin this message. |
| onReply | `((message: MessageItem) => void) \| undefined` | See type | no | — | Reply to this message. |
| onRetry | `((message: MessageItem) => void) \| undefined` | See type | no | — | Retry sending a failed message. |
| onToggleReaction | `((message: MessageItem, emoji: string) => void) \| undefined` | See type | no | — | Toggle a reaction emoji on this message. |
| position | `BurstPosition \| undefined` | "single", "first", "middle", "last" | no | "single" | Position inside a sender burst; drives iMessage asymmetric corner radii and tail placement. |
| quickReactions | `readonly string[] \| undefined` | See type | no | DEFAULT_QUICK_REACTIONS | Quick tapback emoji shown in the hover bar and touch sheet. |
| showAvatar | `boolean \| undefined` | false, true | no | true | Whether to show the sender avatar on `single` / `last` incoming bubbles. Default true. |
| showStatus | `boolean \| undefined` | false, true | no | — | Always render the status/timestamp footer (normally shown on `single` / `last` or when clicked). |
| tails | `boolean \| undefined` | false, true | no | false | Render a subtle corner tail on `single` / `last` bubbles. Default false (asymmetric corners). |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
