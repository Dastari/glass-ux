import { defineMessages, resolveMessages } from "../../lib/i18n/index.js"
import { numberFormat } from "../../lib/locale/intl.js"
import { getLocale } from "../../lib/locale/locale.js"

/** English defaults for the messaging suite. */
export const messagingMessages = defineMessages("messaging", {
  conversationsLabel: "Conversations",
  conversationListLabel: "Conversation list",
  searchConversations: "Search conversations",
  clearSearch: "Clear search",
  newConversation: "New message",
  pinnedHeading: "Pinned",
  allConversationsHeading: "Messages",
  noConversations: "No conversations yet",
  noMatchingConversations: "No matching conversations",
  draftPrefix: (text: string) => `Draft: ${text}`,
  typingPreview: "Typing…",
  mutedLabel: "Muted",
  pinnedLabel: "Pinned",
  failedPreview: "Not delivered",
  unreadCount: (count: number, locale = getLocale()) =>
    count === 1
      ? "1 unread message"
      : `${numberFormat(locale).format(count)} unread messages`,
  conversationActions: (title: string) => `Actions for ${title}`,
  backToConversations: "Back to conversations",
  searchInConversation: "Search in conversation",
  conversationDetails: "Conversation details",
  closeDetails: "Close details",
  transcriptLabel: "Messages",
  loadEarlier: "Load earlier messages",
  loadingEarlier: "Loading earlier messages…",
  today: "Today",
  yesterday: "Yesterday",
  newMessagesDivider: "New messages",
  jumpToLatest: "Jump to latest",
  jumpToLatestCount: (count: number, locale = getLocale()) =>
    count === 1
      ? "1 new message"
      : `${numberFormat(locale).format(count)} new messages`,
  dropFilesHere: "Drop files to attach",
  messageDeleted: "This message was deleted",
  editedLabel: "Edited",
  statusSending: "Sending…",
  statusSent: "Sent",
  statusDelivered: "Delivered",
  statusRead: "Read",
  statusFailed: "Not delivered",
  retrySend: "Retry",
  discardFailed: "Discard",
  replyAction: "Reply",
  copyAction: "Copy text",
  copiedAnnouncement: "Message copied",
  editAction: "Edit",
  pinAction: "Pin",
  unpinAction: "Unpin",
  deleteAction: "Delete",
  moreActions: "More actions",
  reactAction: "Add reaction",
  quickReact: (emoji: string) => `React with ${emoji}`,
  replyingTo: (name: string) => `Replying to ${name}`,
  repliedTo: (name: string) => `Replied to ${name}`,
  editingMessage: "Editing message",
  cancelBanner: "Cancel",
  composerLabel: "Message composer",
  composerPlaceholder: "Message",
  sendAction: "Send message",
  saveEditAction: "Save changes",
  attachAction: "Add attachment",
  emojiAction: "Insert emoji",
  removeAttachment: (name: string) => `Remove ${name}`,
  channelLabel: "Channel",
  characterCount: (
    { count, max }: { count: number; max: number },
    locale = getLocale(),
  ) =>
    `${numberFormat(locale).format(count)} / ${numberFormat(locale).format(max)}`,
  smsSegments: (
    { count, segments }: { count: number; segments: number },
    locale = getLocale(),
  ) =>
    segments === 1
      ? `${numberFormat(locale).format(count)} · 1 SMS`
      : `${numberFormat(locale).format(count)} · ${numberFormat(locale).format(segments)} SMS`,
  typingOne: (name: string) => `${name} is typing…`,
  typingMany: (count: number, locale = getLocale()) =>
    `${numberFormat(locale).format(count)} people are typing…`,
  typingAnonymous: "Typing…",
  openImage: (name: string) => `View ${name}`,
  downloadFile: (name: string) => `Download ${name}`,
  audioAttachment: "Audio message",
  attachmentFallback: "Attachment",
  detailsTitle: "Details",
  participantsHeading: "Participants",
  sharedMediaHeading: "Shared media",
  sharedFilesHeading: "Shared files",
  emptyThreadTitle: "Select a conversation",
  emptyThreadDescription: "Choose a conversation from the list or start a new one.",
  searchMatches: (
    { current, total }: { current: number; total: number },
    locale = getLocale(),
  ) =>
    `${numberFormat(locale).format(current)} of ${numberFormat(locale).format(total)}`,
  noSearchMatches: "No matches",
  previousMatch: "Previous match",
  nextMatch: "Next match",
  closeSearch: "Close search",
  sentBy: (name: string) => `Sent by ${name}`,
  messageActionsTitle: "Message actions",
})

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    messaging: typeof messagingMessages.defaults
  }
}

/** Resolve messaging wording outside React; pass the component's locale. */
export function getMessagingMessages(
  locale = getLocale(),
): typeof messagingMessages.defaults {
  return resolveMessages(
    messagingMessages.namespace,
    messagingMessages.defaults,
    locale,
  )
}
