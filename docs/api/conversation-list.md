# ConversationList

Scannable instant-messaging conversation rail with search, optional filter pills,
iMessage-style pinned strip, avatar + channel corner badges, unread indicators,
hover/focus overflow menu, right-click context menu, and full keyboard navigation.

`import { ConversationList } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/conversation-list)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actions | `readonly ConversationAction[] \| ((conversation: ConversationItem) => readonly ConversationAction[]) \| undefined` | See type | no | — | Per-row actions exposed via both right-click ContextMenu and hover/focus row Menu. |
| conversations | `readonly ConversationItem[]` | See type | yes | — | Conversations to display. Pinned items are grouped first automatically. |
| defaultFilter | `string \| undefined` | See type | no | — | Initial active filter ID when uncontrolled. |
| defaultSearch | `string \| undefined` | See type | no | "" | Initial search query when uncontrolled. |
| empty | `ReactNode` | See type | no | — | Empty state override when no conversations exist. |
| filter | `string \| undefined` | See type | no | — | Controlled active filter ID. |
| filters | `readonly ConversationFilter[] \| undefined` | See type | no | — | Optional filter pills (e.g. All, Unread, SMS). |
| headerActions | `ReactNode` | See type | no | — | Optional extra controls in the header beside the compose button. |
| loading | `boolean \| undefined` | false, true | no | false | Loading state renders `ConversationListSkeleton`. |
| now | `Date \| undefined` | See type | no | — | Reference clock used for formatting relative timestamps (handy for fixed-state demos/tests). |
| onCompose | `(() => void) \| undefined` | See type | no | — | Invoked when the primary compose button in the header is clicked. |
| onFilterChange | `((filterId: string) => void) \| undefined` | See type | no | — | Called when the active filter changes. |
| onSearchChange | `((query: string) => void) \| undefined` | See type | no | — | Called when the search query changes. |
| onSelect | `((conversation: ConversationItem) => void) \| undefined` | See type | no | — | Called when a user selects a conversation. |
| pinnedDisplay | `"section" \| "strip" \| undefined` | "section", "strip" | no | "strip" | How pinned conversations appear: compact avatar strip ("strip") or stacked section ("section"). Default "strip". |
| search | `string \| undefined` | See type | no | — | Controlled search query. |
| searchable | `boolean \| undefined` | false, true | no | true | Show the search input. Default true. |
| selectedId | `string \| null \| undefined` | See type | no | — | Currently selected conversation ID. |
| subtitle | `string \| undefined` | See type | no | — | Optional subtitle below the title (e.g. "People and SMS"). |
| title | `string \| undefined` | See type | no | — | Header title. Defaults to localized "Messages". |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
