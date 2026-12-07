import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type ReactNode,
} from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconAttach,
  IconChevronDown,
  IconChevronUp,
  IconClose,
  IconSearch,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { useControllable } from "../../lib/use-controllable.js"
import { Avatar } from "../avatar/index.js"
import { Button } from "../button/index.js"
import { Input } from "../input/index.js"
import type { LightboxImage } from "../lightbox/types.js"
import { Skeleton } from "../skeleton/index.js"
import { clusterMessages, formatMessageDay } from "./clustering.js"
import { MessageBubble } from "./message-bubble.js"
import { messagingMessages } from "./messages.js"
import type {
  MessageAction,
  MessageAttachment,
  MessageItem,
  MessagingParticipant,
} from "./types.js"
import { TypingIndicator } from "./typing-indicator.js"

const Lightbox = /* @__PURE__ */ lazy(() =>
  import("../lightbox/lightbox.js").then((mod) => ({ default: mod.Lightbox })),
)

export interface MessageListProps extends Omit<ComponentProps<"div">, "children"> {
  /** Messages in chronological order (oldest first). */
  messages: readonly MessageItem[]
  /** Signed-in user ID. Outgoing messages with a different `sender.id` show sender attribution above the burst. */
  currentUserId?: string
  /** Always show sender captions above incoming bursts (e.g. group threads). Default auto (when > 1 distinct incoming sender). */
  showIncomingSender?: boolean
  /** Always show sender captions above outgoing bursts (e.g. shared team inbox). Default auto (when outgoing sender differs from `currentUserId`). */
  showOutgoingSender?: boolean
  /** Show sender avatar next to incoming bursts. Default true. */
  showAvatars?: boolean
  /** Render subtle iMessage tails on burst-ending bubbles. Default false (asymmetric rounded corners). */
  tails?: boolean
  /** Burst clustering window in milliseconds. Default 5 minutes. */
  burstWindowMs?: number
  /** Explicit message ID before which to show the "New messages" divider. */
  unreadDividerBeforeId?: string | null
  /** People currently typing, rendered as a live `TypingIndicator` at the bottom. */
  typing?: readonly MessagingParticipant[]
  /** Called to load older history above the current transcript; scroll position is preserved automatically. */
  onLoadEarlier?: () => void
  /** Whether older messages are available to load. */
  hasEarlier?: boolean
  /** Whether earlier messages are currently loading. */
  loadingEarlier?: boolean
  /** Reference clock used to format "Today" / "Yesterday" dividers. */
  now?: Date
  /** Quick tapback emoji offered in bubble action bars and touch sheets. */
  quickReactions?: readonly string[]
  /** Toggle an emoji reaction on a message. */
  onToggleReaction?: (message: MessageItem, emoji: string) => void
  /** Reply to a message. */
  onReply?: (message: MessageItem) => void
  /** Edit a message. */
  onEdit?: (message: MessageItem) => void
  /** Pin or unpin a message. */
  onPin?: (message: MessageItem) => void
  /** Delete a message. */
  onDelete?: (message: MessageItem) => void
  /** Retry sending a failed message. */
  onRetry?: (message: MessageItem) => void
  /** Discard a failed message. */
  onDiscard?: (message: MessageItem) => void
  /** Additional per-message actions for hover menu, context menu, and touch sheet. */
  messageActions?: readonly MessageAction[] | ((message: MessageItem) => readonly MessageAction[])
  /** Open a non-image attachment (images open in `Lightbox` by default when no custom handler overrides). */
  onOpenAttachment?: (attachment: MessageAttachment, message: MessageItem) => void
  /** Drag-and-drop file handler over the transcript area. */
  onDropFiles?: (files: readonly File[]) => void
  /** Controlled open state of the in-thread search bar. */
  searchOpen?: boolean
  /** Called when the in-thread search bar opens or closes. */
  onSearchOpenChange?: (open: boolean) => void
  /** Initial empty state when the conversation has no messages. */
  empty?: ReactNode
  /** Loading state renders `MessageListSkeleton`. */
  loading?: boolean
}

const BOTTOM_PIN_THRESHOLD_PX = 80

/**
 * Chronological instant messaging transcript with automatic sender-burst clustering,
 * floating glass date pills, unread divider, shared-inbox outgoing attribution, smart
 * bottom-pinning with jump-to-latest pill, scroll-anchored top pagination, in-thread
 * search, lazy `Lightbox` image viewing, drag-and-drop file drop zone, and `TypingIndicator`.
 */
export function MessageList({
  messages: items,
  currentUserId,
  showIncomingSender,
  showOutgoingSender,
  showAvatars = true,
  tails = false,
  burstWindowMs,
  unreadDividerBeforeId,
  typing = [],
  onLoadEarlier,
  hasEarlier = false,
  loadingEarlier = false,
  now,
  quickReactions,
  onToggleReaction,
  onReply,
  onEdit,
  onPin,
  onDelete,
  onRetry,
  onDiscard,
  messageActions,
  onOpenAttachment,
  onDropFiles,
  searchOpen: searchOpenProp,
  onSearchOpenChange,
  empty,
  loading = false,
  className,
  ...rest
}: MessageListProps) {
  const t = useMessages(messagingMessages)
  const locale = useLocale()
  const scrollRef = useRef<HTMLDivElement>(null)
  const pinnedToBottom = useRef(true)
  const prevFirstId = useRef<string | undefined>(items[0]?.id)
  const prevLastId = useRef<string | undefined>(items[items.length - 1]?.id)
  const prevScrollHeight = useRef(0)

  const [atBottom, setAtBottom] = useState(true)
  const [unseenCount, setUnseenCount] = useState(0)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)

  const [searchOpen, setSearchOpen] = useControllable(searchOpenProp, false, onSearchOpenChange)
  const [searchQuery, setSearchQuery] = useState("")
  const [matchIndex, setMatchIndex] = useState(0)

  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const timeline = useMemo(
    () => clusterMessages(items, { burstWindowMs, unreadDividerBeforeId }),
    [items, burstWindowMs, unreadDividerBeforeId],
  )

  const hasMultipleIncomingSenders = useMemo(() => {
    const ids = new Set<string>()
    for (const item of items) {
      if (item.direction === "incoming" && item.sender?.id) ids.add(item.sender.id)
    }
    return ids.size > 1
  }, [items])

  const allImages = useMemo(() => {
    const list: { attachmentId: string; image: LightboxImage }[] = []
    for (const msg of items) {
      for (const att of msg.attachments ?? []) {
        if (att.kind === "image" && (att.url || att.previewUrl)) {
          list.push({
            attachmentId: att.id,
            image: {
              src: att.url ?? att.previewUrl ?? "",
              alt: att.alt ?? att.name,
              caption: att.name,
            },
          })
        }
      }
    }
    return list
  }, [items])

  const searchMatches = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase()
    if (!searchOpen || !needle) return []
    return items
      .filter((m) => !m.deleted && m.body?.toLowerCase().includes(needle))
      .map((m) => m.id)
  }, [items, searchOpen, searchQuery])

  const scrollToMessage = useCallback((messageId: string) => {
    const viewport = scrollRef.current
    if (!viewport) return
    const target = viewport.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(messageId)}"]`)
    if (!target) return
    target.scrollIntoView({ block: "center", behavior: "smooth" })
    setHighlightedId(messageId)
  }, [])

  useEffect(() => {
    if (!highlightedId) return
    const timer = window.setTimeout(() => setHighlightedId(null), 1800)
    return () => window.clearTimeout(timer)
  }, [highlightedId])

  useEffect(() => {
    if (searchMatches.length === 0) {
      setMatchIndex(0)
      return
    }
    const clamped = Math.min(matchIndex, searchMatches.length - 1)
    setMatchIndex(clamped)
    const id = searchMatches[clamped]
    if (id) scrollToMessage(id)
  }, [searchMatches, matchIndex, scrollToMessage])

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const viewport = scrollRef.current
    if (!viewport) return
    viewport.scrollTo({ top: viewport.scrollHeight, behavior })
    pinnedToBottom.current = true
    setAtBottom(true)
    setUnseenCount(0)
  }, [])

  // Preserve scroll position when earlier messages prepend; auto-scroll on new messages when pinned.
  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!viewport) return
    const firstId = items[0]?.id
    const lastId = items[items.length - 1]?.id

    const prepended = prevFirstId.current !== undefined && firstId !== prevFirstId.current && lastId === prevLastId.current
    const appended = lastId !== prevLastId.current

    if (prepended && prevScrollHeight.current > 0) {
      const delta = viewport.scrollHeight - prevScrollHeight.current
      if (delta > 0) viewport.scrollTop += delta
    } else if (appended) {
      const lastMsg = items[items.length - 1]
      if (pinnedToBottom.current || lastMsg?.direction === "outgoing") {
        viewport.scrollTop = viewport.scrollHeight
        pinnedToBottom.current = true
        setAtBottom(true)
        setUnseenCount(0)
      } else {
        setUnseenCount((count) => count + 1)
      }
    }

    prevFirstId.current = firstId
    prevLastId.current = lastId
    prevScrollHeight.current = viewport.scrollHeight
  }, [items, typing.length])

  // Start scrolled to the latest message on initial mount.
  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!viewport) return
    viewport.scrollTop = viewport.scrollHeight
    prevScrollHeight.current = viewport.scrollHeight
  }, [])

  const handleScroll = () => {
    const viewport = scrollRef.current
    if (!viewport) return
    const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
    const nearBottom = distance <= BOTTOM_PIN_THRESHOLD_PX
    pinnedToBottom.current = nearBottom
    setAtBottom(nearBottom)
    if (nearBottom) setUnseenCount(0)
  }

  const handleAttachmentOpen = (attachment: MessageAttachment, message: MessageItem) => {
    if (attachment.kind === "image" && !onOpenAttachment) {
      const idx = allImages.findIndex((entry) => entry.attachmentId === attachment.id)
      if (idx >= 0) {
        setLightboxIndex(idx)
        setLightboxOpen(true)
        return
      }
    }
    onOpenAttachment?.(attachment, message)
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!onDropFiles || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!onDropFiles || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!onDropFiles) return
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!onDropFiles) return
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) onDropFiles(files)
  }

  const resolveActions = (message: MessageItem): readonly MessageAction[] =>
    typeof messageActions === "function" ? messageActions(message) : (messageActions ?? [])

  return (
    <div
      {...rest}
      className={cx("fa-msg-list-wrap", className)}
      data-dragging={dragging ? "" : undefined}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {searchOpen ? (
        <div className="fa-msg-search-bar glass-overlay" role="search" aria-label={t.searchInConversation}>
          <Input
            size="sm"
            autoFocus
            value={searchQuery}
            onValueChange={(value) => {
              setSearchQuery(value)
              setMatchIndex(0)
            }}
            placeholder={t.searchInConversation}
            aria-label={t.searchInConversation}
            icon={<IconSearch />}
            clearable
            onClear={() => setSearchQuery("")}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setSearchOpen(false)
                setSearchQuery("")
              } else if (event.key === "Enter" && searchMatches.length > 0) {
                event.preventDefault()
                setMatchIndex((idx) =>
                  event.shiftKey
                    ? (idx - 1 + searchMatches.length) % searchMatches.length
                    : (idx + 1) % searchMatches.length,
                )
              }
            }}
          />
          {searchQuery.trim() ? (
            <span className="fa-msg-search-count" data-numeric="">
              {searchMatches.length > 0
                ? t.searchMatches({ current: matchIndex + 1, total: searchMatches.length }, locale)
                : t.noSearchMatches}
            </span>
          ) : null}
          <Button
            size="xs"
            variant="ghost"
            icon={<IconChevronUp />}
            aria-label={t.previousMatch}
            disabled={searchMatches.length === 0}
            onClick={() =>
              setMatchIndex((idx) => (idx - 1 + searchMatches.length) % searchMatches.length)
            }
          />
          <Button
            size="xs"
            variant="ghost"
            icon={<IconChevronDown />}
            aria-label={t.nextMatch}
            disabled={searchMatches.length === 0}
            onClick={() => setMatchIndex((idx) => (idx + 1) % searchMatches.length)}
          />
          <Button
            size="xs"
            variant="ghost"
            icon={<IconClose />}
            aria-label={t.closeSearch}
            onClick={() => {
              setSearchOpen(false)
              setSearchQuery("")
            }}
          />
        </div>
      ) : null}

      <div
        ref={scrollRef}
        className="fa-msg-viewport"
        role="log"
        aria-live="off"
        aria-label={t.transcriptLabel}
        data-scroll-container=""
        onScroll={handleScroll}
      >
        <div className="fa-msg-stream">
          {hasEarlier && onLoadEarlier ? (
            <div className="fa-msg-earlier">
              <Button
                size="xs"
                variant="soft"
                icon={<IconArrowUp />}
                disabled={loadingEarlier}
                onClick={onLoadEarlier}
              >
                {loadingEarlier ? t.loadingEarlier : t.loadEarlier}
              </Button>
            </div>
          ) : null}

          {loading ? (
            <MessageListSkeleton />
          ) : items.length === 0 ? (
            <div className="fa-msg-empty">{empty}</div>
          ) : (
            timeline.map((entry) => {
              if (entry.kind === "day") {
                return (
                  <div key={entry.id} className="fa-msg-day-divider" role="separator">
                    <span className="fa-msg-day-pill glass-overlay">
                      {formatMessageDay(entry.date, locale, t, now)}
                    </span>
                  </div>
                )
              }

              if (entry.kind === "unread") {
                return (
                  <div key={entry.id} className="fa-msg-unread-divider" role="separator">
                    <span className="fa-msg-unread-pill">{t.newMessagesDivider}</span>
                  </div>
                )
              }

              if (entry.kind === "system") {
                return (
                  <div key={entry.id} className="fa-msg-system-event" data-message-id={entry.message.id}>
                    <span>{entry.message.body}</span>
                  </div>
                )
              }

              const { burst } = entry
              const isOutgoing = burst.direction === "outgoing"
              const showSenderHeader = isOutgoing
                ? Boolean(
                    burst.sender &&
                      (showOutgoingSender ||
                        (currentUserId !== undefined && burst.sender.id !== currentUserId)),
                  )
                : Boolean(
                    burst.sender && (showIncomingSender ?? hasMultipleIncomingSenders),
                  )

              return (
                <div
                  key={entry.id}
                  className="fa-msg-burst"
                  data-direction={burst.direction}
                >
                  {showSenderHeader && burst.sender ? (
                    <div
                      className="fa-msg-burst-sender"
                      data-direction={burst.direction}
                      data-has-avatar-gutter={!isOutgoing && showAvatars ? "" : undefined}
                    >
                      {isOutgoing ? (
                        <Avatar
                          name={burst.sender.name}
                          src={burst.sender.avatarSrc}
                          size="xs"
                          decorative
                        />
                      ) : null}
                      <span>{burst.sender.name}</span>
                    </div>
                  ) : null}

                  <div className="fa-msg-burst-items">
                    {burst.items.map(({ message, position }) => (
                      <MessageBubble
                        key={message.id}
                        message={message}
                        position={position}
                        tails={tails}
                        showAvatar={showAvatars}
                        highlighted={highlightedId === message.id}
                        highlightQuery={searchOpen ? searchQuery : ""}
                        quickReactions={quickReactions}
                        onToggleReaction={onToggleReaction}
                        onReply={onReply}
                        onEdit={onEdit}
                        onPin={onPin}
                        onDelete={onDelete}
                        onRetry={onRetry}
                        onDiscard={onDiscard}
                        onJumpToMessage={scrollToMessage}
                        onOpenAttachment={handleAttachmentOpen}
                        actions={resolveActions(message)}
                      />
                    ))}
                  </div>
                </div>
              )
            })
          )}

          <TypingIndicator participants={typing} />
        </div>
      </div>

      {!atBottom ? (
        <div className="fa-msg-jump-wrap">
          <Button
            size="sm"
            variant="soft"
            shape={unseenCount > 0 ? "default" : "circle"}
            icon={<IconArrowDown />}
            aria-label={unseenCount > 0 ? t.jumpToLatestCount(unseenCount, locale) : t.jumpToLatest}
            className="fa-msg-jump-btn glass-overlay"
            onClick={() => scrollToBottom("smooth")}
          >
            {unseenCount > 0 ? t.jumpToLatestCount(unseenCount, locale) : undefined}
          </Button>
        </div>
      ) : null}

      {dragging ? (
        <div className="fa-msg-drop-overlay" aria-hidden="true">
          <IconAttach />
          <span>{t.dropFilesHere}</span>
        </div>
      ) : null}

      {lightboxOpen && allImages.length > 0 ? (
        <Suspense fallback={null}>
          <Lightbox
            open={lightboxOpen}
            onOpenChange={setLightboxOpen}
            index={lightboxIndex}
            onIndexChange={setLightboxIndex}
            images={allImages.map((item) => item.image)}
          />
        </Suspense>
      ) : null}
    </div>
  )
}

export interface MessageListSkeletonProps {
  /** Optional class name applied to the skeleton container. */
  className?: string
}

/** Skeleton placeholder matching `MessageList` alternating incoming/outgoing bursts. */
export function MessageListSkeleton({ className }: MessageListSkeletonProps) {
  return (
    <div className={cx("fa-msg-skeleton-list", className)} aria-hidden="true">
      <div className="fa-msg-skeleton-row" data-direction="incoming">
        <Skeleton.Block className="fa-msg-skel-md" radius="tile" />
      </div>
      <div className="fa-msg-skeleton-row" data-direction="incoming">
        <Skeleton.Block className="fa-msg-skel-sm" radius="tile" />
      </div>
      <div className="fa-msg-skeleton-row" data-direction="outgoing">
        <Skeleton.Block className="fa-msg-skel-lg" radius="tile" />
      </div>
      <div className="fa-msg-skeleton-row" data-direction="incoming">
        <Skeleton.Block className="fa-msg-skel-md" radius="tile" />
      </div>
      <div className="fa-msg-skeleton-row" data-direction="outgoing">
        <Skeleton.Block className="fa-msg-skel-sm" radius="tile" />
      </div>
    </div>
  )
}
