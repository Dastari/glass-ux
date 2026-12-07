import { Fragment, useState, type ComponentProps, type ReactNode } from "react"
import { useAnnounce } from "../../hooks/use-announce.js"
import {
  IconAlert,
  IconCheck,
  IconCheckCheck,
  IconClock,
  IconCopy,
  IconDownload,
  IconEdit,
  IconExternalLink,
  IconMoreHorizontal,
  IconPin,
  IconPlay,
  IconRefresh,
  IconReply,
  IconSmile,
  IconTrash,
} from "../../icons/generated/icons.js"
import { writeClipboardText } from "../../lib/clipboard.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { listFormat, numberFormat } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Avatar } from "../avatar/index.js"
import { Button } from "../button/index.js"
import { formatBytes } from "../byte-size-field/bytes.js"
import { ContextMenu } from "../context-menu/index.js"
import { EmojiPopover } from "../emoji-picker/emoji-popover.js"
import { FileIcon } from "../file-icon/index.js"
import { Menu } from "../menu/index.js"
import type { Reaction } from "../reaction-bar/reaction-bar.js"
import { Sheet } from "../sheet/index.js"
import { Tooltip } from "../tooltip/index.js"
import { formatMessageTime, isEmojiOnly } from "./clustering.js"
import { messagingMessages } from "./messages.js"
import type { BurstPosition, MessageAction, MessageAttachment, MessageItem } from "./types.js"

const DEFAULT_QUICK_REACTIONS = ["👍", "❤️", "😄", "😮", "😢", "🎉"] as const
const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/g

function renderHighlighted(text: string, query: string, keyPrefix: string): ReactNode {
  const needle = query.trim()
  if (!needle) return text
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const parts = text.split(new RegExp(`(${escaped})`, "gi"))
  return parts.map((part, index) =>
    part.toLowerCase() === needle.toLowerCase() ? (
      <mark key={`${keyPrefix}-${index}`} className="fa-msg-mark">
        {part}
      </mark>
    ) : (
      <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>
    ),
  )
}

function renderMessageText(body: string, highlightQuery = ""): ReactNode {
  const parts = body.split(URL_PATTERN)
  return parts.map((part, index) => {
    if (index % 2 === 1 && /^https?:\/\//.test(part)) {
      return (
        <a
          key={`url-${index}`}
          className="fa-msg-link"
          href={part}
          target="_blank"
          rel="noopener noreferrer"
        >
          {renderHighlighted(part, highlightQuery, `u-${index}`)}
        </a>
      )
    }
    return <Fragment key={`txt-${index}`}>{renderHighlighted(part, highlightQuery, `t-${index}`)}</Fragment>
  })
}

export interface MessageBubbleProps extends Omit<ComponentProps<"div">, "children"> {
  /** Message data to render. */
  message: MessageItem
  /** Position inside a sender burst; drives iMessage asymmetric corner radii and tail placement. */
  position?: BurstPosition
  /** Render a subtle corner tail on `single` / `last` bubbles. Default false (asymmetric corners). */
  tails?: boolean
  /** Whether to show the sender avatar on `single` / `last` incoming bubbles. Default true. */
  showAvatar?: boolean
  /** Always render the status/timestamp footer (normally shown on `single` / `last` or when clicked). */
  showStatus?: boolean
  /** Highlight this bubble (e.g. after jumping to a replied-to or searched message). */
  highlighted?: boolean
  /** Search term to highlight inside the message body. */
  highlightQuery?: string
  /** Quick tapback emoji shown in the hover bar and touch sheet. */
  quickReactions?: readonly string[]
  /** Toggle a reaction emoji on this message. */
  onToggleReaction?: (message: MessageItem, emoji: string) => void
  /** Reply to this message. */
  onReply?: (message: MessageItem) => void
  /** Edit this message. */
  onEdit?: (message: MessageItem) => void
  /** Pin or unpin this message. */
  onPin?: (message: MessageItem) => void
  /** Delete this message. */
  onDelete?: (message: MessageItem) => void
  /** Retry sending a failed message. */
  onRetry?: (message: MessageItem) => void
  /** Discard a failed message. */
  onDiscard?: (message: MessageItem) => void
  /** Jump to the referenced message when clicking a reply quote. */
  onJumpToMessage?: (messageId: string) => void
  /** Open an image attachment (e.g. in `Lightbox`). */
  onOpenAttachment?: (attachment: MessageAttachment, message: MessageItem) => void
  /** Extra actions appended to the hover menu, right-click context menu, and touch action sheet. */
  actions?: readonly MessageAction[]
}

/**
 * An iMessage-style instant messaging bubble with burst-aware asymmetric corner radii,
 * optional corner tail, reply quotes, media/file attachments, link previews, overlapping
 * tapback reactions, anchored failure recovery, and unified hover/context/sheet action menus.
 */
export function MessageBubble({
  message,
  position = "single",
  tails = false,
  showAvatar = true,
  showStatus,
  highlighted = false,
  highlightQuery = "",
  quickReactions = DEFAULT_QUICK_REACTIONS,
  onToggleReaction,
  onReply,
  onEdit,
  onPin,
  onDelete,
  onRetry,
  onDiscard,
  onJumpToMessage,
  onOpenAttachment,
  actions = [],
  className,
  ...rest
}: MessageBubbleProps) {
  const messages = useMessages(messagingMessages)
  const locale = useLocale()
  const announce = useAnnounce()
  const [revealTime, setRevealTime] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  const isOutgoing = message.direction === "outgoing"
  const isEndOfBurst = position === "single" || position === "last"
  const isFailed = message.status === "failed"
  const hasAttachments = (message.attachments?.length ?? 0) > 0
  const emojiOnly =
    !message.deleted &&
    !hasAttachments &&
    !message.replyTo &&
    !message.linkPreview &&
    !message.content &&
    isEmojiOnly(message.body)

  const imageAttachments = (message.attachments ?? []).filter((a) => a.kind === "image")
  const otherAttachments = (message.attachments ?? []).filter((a) => a.kind !== "image")
  const visibleReactions = (message.reactions ?? []).filter((r) => r.count > 0)

  const builtInActions: MessageAction[] = []
  if (!message.deleted) {
    if (onReply) {
      builtInActions.push({
        id: "reply",
        label: messages.replyAction,
        icon: <IconReply />,
        onSelect: () => onReply(message),
      })
    }
    if (message.body) {
      builtInActions.push({
        id: "copy",
        label: messages.copyAction,
        icon: <IconCopy />,
        onSelect: () => {
          void writeClipboardText(message.body ?? "")
            .then(() => announce(messages.copiedAnnouncement))
            .catch(() => {})
        },
      })
    }
    if (onEdit && isOutgoing) {
      builtInActions.push({
        id: "edit",
        label: messages.editAction,
        icon: <IconEdit />,
        onSelect: () => onEdit(message),
      })
    }
    if (onPin) {
      builtInActions.push({
        id: "pin",
        label: message.pinned ? messages.unpinAction : messages.pinAction,
        icon: <IconPin />,
        onSelect: () => onPin(message),
      })
    }
    if (isFailed && onRetry) {
      builtInActions.push({
        id: "retry",
        label: messages.retrySend,
        icon: <IconRefresh />,
        onSelect: () => onRetry(message),
      })
    }
    if (onDelete) {
      builtInActions.push({
        id: "delete",
        label: messages.deleteAction,
        icon: <IconTrash />,
        tone: "danger",
        onSelect: () => onDelete(message),
      })
    }
  }
  const allActions = [...builtInActions, ...actions]

  const timeText = formatMessageTime(message.at, locale)
  const shouldShowFooter = Boolean(showStatus ?? (isEndOfBurst || revealTime || isFailed))

  const statusMeta = (() => {
    switch (message.status) {
      case "sending":
        return { icon: <IconClock aria-hidden />, label: messages.statusSending }
      case "sent":
        return { icon: <IconCheck aria-hidden />, label: messages.statusSent }
      case "delivered":
        return { icon: <IconCheckCheck aria-hidden />, label: messages.statusDelivered }
      case "read":
        return { icon: <IconCheckCheck aria-hidden />, label: messages.statusRead, read: true }
      case "failed":
        return { icon: <IconAlert aria-hidden />, label: messages.statusFailed, failed: true }
      default:
        return null
    }
  })()

  const reactionTooltip = (reaction: Reaction) => {
    if (reaction.people && reaction.people.length > 0) {
      return `${reaction.emoji} ${listFormat(locale, { type: "conjunction" }).format(reaction.people)}`
    }
    return `${reaction.emoji} ${numberFormat(locale).format(reaction.count)}`
  }

  const bubbleBody = (
    <div
      className={cx("fa-msg-bubble", !isOutgoing && !emojiOnly && "glass-control")}
      data-direction={message.direction}
      data-position={position}
      data-tail={tails && isEndOfBurst && !emojiOnly ? "" : undefined}
      data-emoji-only={emojiOnly ? "" : undefined}
      data-deleted={message.deleted ? "" : undefined}
      data-failed={isFailed ? "" : undefined}
      data-has-reactions={visibleReactions.length > 0 ? "" : undefined}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return
        if (!isEndOfBurst) setRevealTime((prev) => !prev)
      }}
    >
      {message.deleted ? (
        <p className="fa-msg-deleted">{messages.messageDeleted}</p>
      ) : (
        <>
          {message.replyTo ? (
            <button
              type="button"
              className="fa-msg-reply-quote"
              aria-description={messages.repliedTo(message.replyTo.senderName)}
              onClick={() => onJumpToMessage?.(message.replyTo!.id)}
            >
              <span className="fa-msg-reply-sender">{message.replyTo.senderName}</span>
              <span className="fa-msg-reply-snippet">
                {message.replyTo.snippet || message.replyTo.attachmentLabel || messages.attachmentFallback}
              </span>
            </button>
          ) : null}

          {imageAttachments.length > 0 ? (
            <div
              className="fa-msg-media-grid"
              data-count={Math.min(imageAttachments.length, 4)}
            >
              {imageAttachments.map((att) => (
                <button
                  key={att.id}
                  type="button"
                  className="fa-msg-media-tile"
                  aria-label={messages.openImage(att.alt ?? att.name)}
                  onClick={() => onOpenAttachment?.(att, message)}
                >
                  <img
                    src={att.previewUrl ?? att.url}
                    alt={att.alt ?? att.name}
                    className="fa-msg-media-img"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          ) : null}

          {otherAttachments.length > 0 ? (
            <div className="fa-msg-files">
              {otherAttachments.map((att) =>
                att.kind === "audio" ? (
                  <div key={att.id} className="fa-msg-audio-card">
                    <span className="fa-msg-audio-icon" aria-hidden="true">
                      <IconPlay />
                    </span>
                    <span className="fa-msg-file-meta">
                      <span className="fa-msg-file-name">{att.name || messages.audioAttachment}</span>
                      {att.sizeBytes !== undefined ? (
                        <span className="fa-msg-file-size" data-numeric="">
                          {formatBytes(att.sizeBytes, { locale })}
                        </span>
                      ) : null}
                    </span>
                    {att.url ? (
                      <audio controls preload="none" src={att.url} className="fa-msg-audio-el" />
                    ) : null}
                  </div>
                ) : (
                  <a
                    key={att.id}
                    className="fa-msg-file-card"
                    href={att.url ?? "#"}
                    download={att.url ? att.name : undefined}
                    onClick={(event) => {
                      if (!att.url) {
                        event.preventDefault()
                        onOpenAttachment?.(att, message)
                      }
                    }}
                  >
                    <span className="fa-msg-file-icon" aria-hidden="true">
                      <FileIcon name={att.name} mime={att.mimeType} />
                    </span>
                    <span className="fa-msg-file-meta">
                      <span className="fa-msg-file-name">{att.name}</span>
                      {att.sizeBytes !== undefined ? (
                        <span className="fa-msg-file-size" data-numeric="">
                          {formatBytes(att.sizeBytes, { locale })}
                        </span>
                      ) : null}
                    </span>
                    <span className="fa-msg-file-dl" aria-hidden="true">
                      <IconDownload />
                    </span>
                  </a>
                ),
              )}
            </div>
          ) : null}

          {message.body ? (
            <p className={cx("fa-msg-text", emojiOnly && "fa-msg-text-emoji")}>
              {renderMessageText(message.body, highlightQuery)}
            </p>
          ) : null}

          {message.content ? <div className="fa-msg-custom">{message.content}</div> : null}

          {message.linkPreview ? (
            <a
              href={message.linkPreview.url}
              target="_blank"
              rel="noopener noreferrer"
              className="fa-msg-link-card"
            >
              {message.linkPreview.imageUrl ? (
                <img
                  src={message.linkPreview.imageUrl}
                  alt=""
                  className="fa-msg-link-thumb"
                  loading="lazy"
                />
              ) : null}
              <span className="fa-msg-link-body">
                {message.linkPreview.siteName ? (
                  <span className="fa-msg-link-site">
                    <span>{message.linkPreview.siteName}</span>
                    <IconExternalLink aria-hidden />
                  </span>
                ) : null}
                <span className="fa-msg-link-title">{message.linkPreview.title}</span>
                {message.linkPreview.description ? (
                  <span className="fa-msg-link-desc">{message.linkPreview.description}</span>
                ) : null}
              </span>
            </a>
          ) : null}
        </>
      )}

      {visibleReactions.length > 0 ? (
        <div className="fa-msg-tapbacks" role="group" aria-label={messages.reactAction}>
          {visibleReactions.map((reaction) => (
            <Tooltip key={reaction.emoji} content={reactionTooltip(reaction)}>
              <button
                type="button"
                className="fa-msg-tapback glass-overlay"
                data-reacted={reaction.reacted ? "" : undefined}
                aria-pressed={Boolean(reaction.reacted)}
                aria-label={`${reaction.emoji} ${numberFormat(locale).format(reaction.count)}`}
                onClick={() => onToggleReaction?.(message, reaction.emoji)}
              >
                <span className="fa-msg-tapback-emoji" aria-hidden="true">
                  {reaction.emoji}
                </span>
                {reaction.count > 1 ? (
                  <span className="fa-msg-tapback-count" data-numeric="" aria-hidden="true">
                    {numberFormat(locale).format(reaction.count)}
                  </span>
                ) : null}
              </button>
            </Tooltip>
          ))}
        </div>
      ) : null}
    </div>
  )

  const actionPill =
    !message.deleted && (onToggleReaction || allActions.length > 0) ? (
      <div className="fa-msg-actions-bar glass-overlay" role="toolbar" aria-label={messages.messageActionsTitle}>
        {onToggleReaction
          ? quickReactions.slice(0, 3).map((emoji) => (
              <Tooltip key={emoji} content={messages.quickReact(emoji)}>
                <button
                  type="button"
                  className="fa-msg-quick-react"
                  aria-label={messages.quickReact(emoji)}
                  onClick={() => onToggleReaction(message, emoji)}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              </Tooltip>
            ))
          : null}

        {onToggleReaction ? (
          <EmojiPopover
            align={isOutgoing ? "end" : "start"}
            onPick={(pick) => onToggleReaction(message, pick.emoji)}
            trigger={
              <Button
                size="xs"
                variant="ghost"
                shape="circle"
                icon={<IconSmile />}
                aria-label={messages.reactAction}
              />
            }
          />
        ) : null}

        {onReply ? (
          <Tooltip content={messages.replyAction}>
            <Button
              size="xs"
              variant="ghost"
              shape="circle"
              icon={<IconReply />}
              aria-label={messages.replyAction}
              onClick={() => onReply(message)}
            />
          </Tooltip>
        ) : null}

        {allActions.length > 0 ? (
          <Menu.Root>
            <Menu.Trigger
              render={
                <Button
                  size="xs"
                  variant="ghost"
                  shape="circle"
                  icon={<IconMoreHorizontal />}
                  aria-label={messages.moreActions}
                />
              }
            />
            <Menu.Popup align={isOutgoing ? "end" : "start"}>
              {allActions.map((action) => (
                <Menu.Item
                  key={action.id}
                  icon={action.icon}
                  tone={action.tone}
                  disabled={action.disabled}
                  disabledReason={action.disabledReason}
                  onClick={() => action.onSelect(message)}
                >
                  {action.label}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Root>
        ) : null}
      </div>
    ) : null

  return (
    <div
      {...rest}
      className={cx("fa-msg-row", className)}
      data-message-id={message.id}
      data-direction={message.direction}
      data-position={position}
      data-highlighted={highlighted ? "" : undefined}
    >
      {!isOutgoing && showAvatar ? (
        <span className="fa-msg-avatar-gutter">
          {isEndOfBurst && message.sender ? (
            <Avatar
              name={message.sender.name}
              src={message.sender.avatarSrc}
              size="xs"
              decorative
            />
          ) : null}
        </span>
      ) : null}

      <div className="fa-msg-col" data-direction={message.direction}>
        <div className="fa-msg-bubble-line" data-direction={message.direction}>
          {isFailed && isOutgoing ? (
            <Tooltip content={message.error ?? messages.statusFailed}>
              <Button
                size="xs"
                variant="danger-soft"
                shape="circle"
                icon={<IconAlert />}
                aria-label={messages.statusFailed}
                className="fa-msg-failed-badge"
                onClick={() => (onRetry ? onRetry(message) : setSheetOpen(true))}
              />
            </Tooltip>
          ) : null}

          {allActions.length > 0 ? (
            <ContextMenu.Root>
              <ContextMenu.Trigger className="fa-msg-context-trigger">
                {bubbleBody}
              </ContextMenu.Trigger>
              <ContextMenu.Popup>
                {allActions.map((action) => (
                  <Menu.Item
                    key={action.id}
                    icon={action.icon}
                    tone={action.tone}
                    disabled={action.disabled}
                    disabledReason={action.disabledReason}
                    onClick={() => action.onSelect(message)}
                  >
                    {action.label}
                  </Menu.Item>
                ))}
              </ContextMenu.Popup>
            </ContextMenu.Root>
          ) : (
            bubbleBody
          )}

          {actionPill}

          {!message.deleted && (onToggleReaction || allActions.length > 0) ? (
            <Button
              size="xs"
              variant="ghost"
              shape="circle"
              icon={<IconMoreHorizontal />}
              aria-label={messages.moreActions}
              className="fa-msg-touch-more"
              onClick={() => setSheetOpen(true)}
            />
          ) : null}
        </div>

        {isFailed && (message.error || onRetry || onDiscard) ? (
          <div className="fa-msg-error-row" role="alert">
            <span className="fa-msg-error-text">{message.error ?? messages.statusFailed}</span>
            {onRetry ? (
              <Button size="xs" variant="danger-soft" icon={<IconRefresh />} onClick={() => onRetry(message)}>
                {messages.retrySend}
              </Button>
            ) : null}
            {onDiscard ? (
              <Button size="xs" variant="ghost" onClick={() => onDiscard(message)}>
                {messages.discardFailed}
              </Button>
            ) : null}
          </div>
        ) : null}

        {shouldShowFooter ? (
          <div className="fa-msg-meta" data-direction={message.direction}>
            {message.pinned ? (
              <span className="fa-msg-meta-pin" title={messages.pinnedLabel}>
                <IconPin aria-hidden />
              </span>
            ) : null}
            {message.channel ? (
              <span className="fa-msg-meta-channel">
                {message.channel.icon ? <span aria-hidden="true">{message.channel.icon}</span> : null}
                <span>{message.channel.label}</span>
              </span>
            ) : null}
            <time className="fa-msg-meta-time" dateTime={new Date(message.at).toISOString()} data-numeric="">
              {timeText}
            </time>
            {message.editedAt ? <span className="fa-msg-meta-edited">{messages.editedLabel}</span> : null}
            {isOutgoing && statusMeta && !isFailed ? (
              <span
                className="fa-msg-meta-status"
                role="img"
                data-read={statusMeta.read ? "" : undefined}
                aria-label={statusMeta.label}
                title={statusMeta.label}
              >
                {statusMeta.icon}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {sheetOpen ? (
        <Sheet.Root open={sheetOpen} onOpenChange={setSheetOpen} side="bottom">
          <Sheet.Popup size="sm" aria-label={messages.messageActionsTitle}>
            <Sheet.Header title={messages.messageActionsTitle} />
            <Sheet.Body className="fa-msg-sheet-body">
              {onToggleReaction ? (
                <div className="fa-msg-sheet-reactions" role="group" aria-label={messages.reactAction}>
                  {quickReactions.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="fa-msg-sheet-react-btn glass-control"
                      aria-label={messages.quickReact(emoji)}
                      onClick={() => {
                        onToggleReaction(message, emoji)
                        setSheetOpen(false)
                      }}
                    >
                      <span aria-hidden="true">{emoji}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="fa-msg-sheet-actions">
                {allActions.map((action) => (
                  <Button
                    key={action.id}
                    variant={action.tone === "danger" ? "danger-soft" : "ghost"}
                    icon={action.icon}
                    disabled={action.disabled}
                    block
                    className="fa-msg-sheet-action-btn"
                    onClick={() => {
                      action.onSelect(message)
                      setSheetOpen(false)
                    }}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            </Sheet.Body>
          </Sheet.Popup>
        </Sheet.Root>
      ) : null}
    </div>
  )
}
