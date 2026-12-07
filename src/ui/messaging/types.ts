import type { ReactNode } from "react"
import type { Presence } from "../avatar/avatar.js"
import type { Reaction } from "../reaction-bar/reaction-bar.js"

/** A person or workspace operator participating in a conversation. */
export interface MessagingParticipant {
  /** Stable identifier used to cluster consecutive bursts and match the current user. */
  id: string
  /** Display name. */
  name: string
  /** Optional profile image URL; falls back to initials. */
  avatarSrc?: string
  /** Optional live availability indicator. */
  presence?: Presence
  /** Optional secondary label shown in details or group rosters (e.g. "Admin", "+61 400 555 014"). */
  detail?: string
}

/** A semantic tone shared by channel badges and notices. */
export type MessagingTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info"

/** A transport or routing channel (e.g. in-app chat, SMS, email). */
export interface MessagingChannel {
  /** Stable channel identifier (e.g. "sms", "chat"). */
  id: string
  /** Short visible label (e.g. "SMS", "Chat"). */
  label: string
  /** Optional icon rendered inside the channel badge or avatar corner. */
  icon?: ReactNode
  /** Semantic tone for the badge. Default "neutral". */
  tone?: MessagingTone
  /** Optional destination or routing detail (e.g. "+61 400 555 014"). */
  detail?: string
}

/** Delivery lifecycle of an outgoing message. */
export type MessageDeliveryStatus = "sending" | "sent" | "delivered" | "read" | "failed"

/** A media item or file attached to a message. */
export interface MessageAttachment {
  /** Stable attachment identifier. */
  id: string
  /** Kind of attachment, controlling how it is laid out inside a bubble. */
  kind: "image" | "video" | "audio" | "file"
  /** Filename or short caption. */
  name: string
  /** Source or download URL. */
  url?: string
  /** Optional thumbnail URL (falls back to `url` for images). */
  previewUrl?: string
  /** MIME type, when known. */
  mimeType?: string
  /** Size in bytes, formatted with the active locale. */
  sizeBytes?: number
  /** Intrinsic width in pixels, used to reserve aspect ratio for images/video. */
  width?: number
  /** Intrinsic height in pixels, used to reserve aspect ratio for images/video. */
  height?: number
  /** Alt text for images; defaults to `name`. */
  alt?: string
}

/** A quoted message referenced by a reply. */
export interface MessageReplyRef {
  /** ID of the referenced message, used to scroll and highlight when clicked. */
  id: string
  /** Display name of the original sender. */
  senderName: string
  /** Short excerpt of the original message. */
  snippet: string
  /** Optional fallback label when replying to an attachment-only message. */
  attachmentLabel?: string
}

/** Rich link metadata rendered as a compact card inside a message bubble. */
export interface MessageLinkPreview {
  /** Destination URL. */
  url: string
  /** Link title. */
  title: string
  /** Short summary line. */
  description?: string
  /** Source site or domain label. */
  siteName?: string
  /** Optional thumbnail URL. */
  imageUrl?: string
}

/** A single message or system event in a conversation transcript. */
export interface MessageItem {
  /** Stable identifier. */
  id: string
  /** Incoming (start-aligned), outgoing (end-aligned), or centred system event. */
  direction: "incoming" | "outgoing" | "system"
  /** Who sent the message. For outgoing team-inbox messages, shown above the burst when distinct. */
  sender?: MessagingParticipant
  /** Plain-text message body. */
  body?: string
  /** Timestamp as epoch milliseconds, ISO string or Date. */
  at: Date | number | string
  /** Timestamp of the last edit; renders an "Edited" marker. */
  editedAt?: Date | number | string
  /** Soft-deleted message; keeps its place with a muted tombstone line. */
  deleted?: boolean
  /** Delivery status for outgoing messages. */
  status?: MessageDeliveryStatus
  /** Error explanation anchored directly beneath a failed message, with Retry/Discard. */
  error?: string
  /** Transport or channel used for this message (e.g. SMS). */
  channel?: MessagingChannel
  /** Quoted message this item replies to. */
  replyTo?: MessageReplyRef
  /** Attached images, audio, video or files. */
  attachments?: readonly MessageAttachment[]
  /** Optional link preview card. */
  linkPreview?: MessageLinkPreview
  /** Tapback reactions on this message. */
  reactions?: readonly Reaction[]
  /** Whether this message is pinned in the conversation. */
  pinned?: boolean
  /** Marks the first unread message when `unreadDividerBeforeId` is not set explicitly. */
  unread?: boolean
  /** Optional custom React content rendered inside the bubble. */
  content?: ReactNode
}

/** A conversation summary shown in the conversation rail. */
export interface ConversationItem {
  /** Stable conversation identifier. */
  id: string
  /** Contact, group or thread display title. */
  title: string
  /** Participants in the conversation; drives single `Avatar` or group `AvatarGroup`. */
  participants?: readonly MessagingParticipant[]
  /** Explicit avatar image override when `participants` is omitted. */
  avatarSrc?: string
  /** Live presence indicator for 1:1 conversations. */
  presence?: Presence
  /** Primary channel/transport for the thread (drawn as a compact avatar badge). */
  channel?: MessagingChannel
  /** Latest message excerpt. */
  preview?: string
  /** Unsent draft text; takes precedence over `preview` with a localized "Draft:" prefix. */
  draft?: string
  /** Whether someone in this thread is currently typing. */
  typing?: boolean
  /** Timestamp of the latest activity. */
  at?: Date | number | string
  /** Number of unread messages in this conversation. */
  unreadCount?: number
  /** Pinned to the top of the conversation list. */
  pinned?: boolean
  /** Notifications muted for this conversation. */
  muted?: boolean
  /** Archived flag (for host filtering or display). */
  archived?: boolean
  /** Optional status indicator for the latest outgoing message (e.g. "failed"). */
  status?: "sending" | "failed"
}

/** An action offered on a message across hover toolbar, context menu and touch sheet. */
export interface MessageAction {
  /** Stable action identifier. */
  id: string
  /** Human-readable action label. */
  label: string
  /** Leading icon. */
  icon?: ReactNode
  /** Visual tone ("danger" for destructive actions). */
  tone?: "default" | "danger"
  /** Disabled state. */
  disabled?: boolean
  /** Optional explanation when disabled. */
  disabledReason?: string
  /** Invoked when selected for a message. */
  onSelect: (message: MessageItem) => void
}

/** An action offered on a conversation row across row menu and right-click context menu. */
export interface ConversationAction {
  /** Stable action identifier. */
  id: string
  /** Human-readable action label. */
  label: string
  /** Leading icon. */
  icon?: ReactNode
  /** Visual tone ("danger" for destructive actions). */
  tone?: "default" | "danger"
  /** Disabled state. */
  disabled?: boolean
  /** Invoked when selected for a conversation. */
  onSelect: (conversation: ConversationItem) => void
}

/** A filter tab or pill in `ConversationList`. */
export interface ConversationFilter {
  /** Stable filter identifier. */
  id: string
  /** Visible filter label. */
  label: string
  /** Predicate deciding whether a conversation matches this filter. Omit to match all. */
  matches?: (conversation: ConversationItem) => boolean
  /** Optional explicit count override. */
  count?: number
}

/** A pending attachment staged inside `MessageComposer`. */
export interface MessageComposerAttachment {
  /** Stable attachment identifier. */
  id: string
  /** File display name. */
  name: string
  /** Media category. */
  kind: "image" | "video" | "audio" | "file"
  /** File size in bytes. */
  sizeBytes?: number
  /** Preview object URL for images/video. */
  previewUrl?: string
  /** Underlying File when added via picker, drop or paste. */
  file?: File
  /** Optional upload progress from 0 to 100. */
  progress?: number
}

/** Payload passed to `MessageComposer`'s `onSend` handler. */
export interface MessageComposerDraft {
  /** Trimmed message text. */
  body: string
  /** Staged attachments included with the send. */
  attachments: readonly MessageComposerAttachment[]
  /** Active reply reference, if replying to a message. */
  replyTo?: MessageReplyRef | null
  /** ID of the message being edited, if in edit mode. */
  editingId?: string | null
  /** Active channel identifier, when channel selection is used. */
  channelId?: string
}

/** An inline notice shown inside the composer (e.g. provider offline or read-only banner). */
export interface MessageComposerNotice {
  /** Semantic tone. */
  tone?: MessagingTone
  /** Short factual message. */
  text: string
  /** Optional trailing action button inside the notice. */
  action?: {
    label: string
    onClick: () => void
  }
}

/** An extra action in the composer's `+` menu (e.g. attach template, share location). */
export interface MessageComposerMenuAction {
  /** Stable identifier. */
  id: string
  /** Menu item label. */
  label: string
  /** Leading icon. */
  icon?: ReactNode
  /** Disabled state. */
  disabled?: boolean
  /** Invoked when chosen. */
  onSelect: () => void
}

/** Position of a message bubble inside a clustered sender burst. */
export type BurstPosition = "single" | "first" | "middle" | "last"

/** A clustered sequence of messages from the same sender within the burst window. */
export interface MessageBurst {
  /** Stable burst key derived from its first message ID. */
  id: string
  /** Direction shared by every message in the burst. */
  direction: "incoming" | "outgoing"
  /** Sender shared by every message in the burst. */
  sender?: MessagingParticipant
  /** Channel shared by every message in the burst. */
  channel?: MessagingChannel
  /** Messages in chronological order with their computed burst position. */
  items: readonly {
    message: MessageItem
    position: BurstPosition
  }[]
}

/** A chronological segment inside a message transcript. */
export type MessageTimelineEntry =
  | { kind: "day"; id: string; date: Date }
  | { kind: "unread"; id: string }
  | { kind: "system"; id: string; message: MessageItem }
  | { kind: "burst"; id: string; burst: MessageBurst }
