import { useMemo, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react"
import {
  IconAlert,
  IconBellOff,
  IconChat,
  IconEdit,
  IconMoreHorizontal,
  IconPin,
  IconSearch,
} from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { useControllable } from "../../lib/use-controllable.js"
import { Avatar, AvatarGroup, AvatarSkeleton } from "../avatar/index.js"
import { CountBadge } from "../badge/index.js"
import { Button } from "../button/index.js"
import { ContextMenu } from "../context-menu/index.js"
import { EmptyState } from "../empty-state/index.js"
import { Input } from "../input/index.js"
import { Menu } from "../menu/index.js"
import { Skeleton } from "../skeleton/index.js"
import { Tooltip } from "../tooltip/index.js"
import { formatConversationTimestamp } from "./clustering.js"
import { messagingMessages } from "./messages.js"
import type { ConversationAction, ConversationFilter, ConversationItem } from "./types.js"

export interface ConversationListProps extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  /** Conversations to display. Pinned items are grouped first automatically. */
  conversations: readonly ConversationItem[]
  /** Currently selected conversation ID. */
  selectedId?: string | null
  /** Called when a user selects a conversation. */
  onSelect?: (conversation: ConversationItem) => void
  /** Header title. Defaults to localized "Messages". */
  title?: string
  /** Optional subtitle below the title (e.g. "People and SMS"). */
  subtitle?: string
  /** Invoked when the primary compose button in the header is clicked. */
  onCompose?: () => void
  /** Optional extra controls in the header beside the compose button. */
  headerActions?: ReactNode
  /** Show the search input. Default true. */
  searchable?: boolean
  /** Controlled search query. */
  search?: string
  /** Initial search query when uncontrolled. */
  defaultSearch?: string
  /** Called when the search query changes. */
  onSearchChange?: (query: string) => void
  /** Optional filter pills (e.g. All, Unread, SMS). */
  filters?: readonly ConversationFilter[]
  /** Controlled active filter ID. */
  filter?: string
  /** Initial active filter ID when uncontrolled. */
  defaultFilter?: string
  /** Called when the active filter changes. */
  onFilterChange?: (filterId: string) => void
  /** How pinned conversations appear: compact avatar strip ("strip") or stacked section ("section"). Default "strip". */
  pinnedDisplay?: "strip" | "section"
  /** Per-row actions exposed via both right-click ContextMenu and hover/focus row Menu. */
  actions?: readonly ConversationAction[] | ((conversation: ConversationItem) => readonly ConversationAction[])
  /** Reference clock used for formatting relative timestamps (handy for fixed-state demos/tests). */
  now?: Date
  /** Loading state renders `ConversationListSkeleton`. */
  loading?: boolean
  /** Empty state override when no conversations exist. */
  empty?: ReactNode
}

function ConversationAvatar({ conversation, size = "md" }: { conversation: ConversationItem; size?: "sm" | "md" | "lg" }) {
  const participants = conversation.participants ?? []
  const first = participants[0]
  const isGroup = participants.length > 1

  return (
    <span className="fa-conv-avatar-wrap">
      {isGroup ? (
        <AvatarGroup
          people={participants.map((p) => ({ name: p.name, src: p.avatarSrc }))}
          max={2}
          size={size === "lg" ? "md" : "sm"}
        />
      ) : (
        <Avatar
          name={first?.name ?? conversation.title}
          src={first?.avatarSrc ?? conversation.avatarSrc}
          presence={first?.presence ?? conversation.presence}
          size={size}
          decorative
        />
      )}
      {conversation.channel?.icon ? (
        <span
          className="fa-conv-channel-badge"
          data-tone={conversation.channel.tone ?? "neutral"}
          title={conversation.channel.label}
          aria-hidden="true"
        >
          {conversation.channel.icon}
        </span>
      ) : null}
    </span>
  )
}

/**
 * Scannable instant-messaging conversation rail with search, optional filter pills,
 * iMessage-style pinned strip, avatar + channel corner badges, unread indicators,
 * hover/focus overflow menu, right-click context menu, and full keyboard navigation.
 */
export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  title,
  subtitle,
  onCompose,
  headerActions,
  searchable = true,
  search,
  defaultSearch = "",
  onSearchChange,
  filters,
  filter,
  defaultFilter,
  onFilterChange,
  pinnedDisplay = "strip",
  actions,
  now,
  loading = false,
  empty,
  className,
  ...rest
}: ConversationListProps) {
  const messages = useMessages(messagingMessages)
  const locale = useLocale()
  const [query, setQuery] = useControllable(search, defaultSearch, onSearchChange)
  const [activeFilterId, setActiveFilterId] = useControllable(
    filter,
    defaultFilter ?? filters?.[0]?.id ?? "",
    onFilterChange,
  )
  const listRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const activeFilter = filters?.find((f) => f.id === activeFilterId)
    const needle = query.trim().toLowerCase()
    return conversations.filter((conv) => {
      if (activeFilter?.matches && !activeFilter.matches(conv)) return false
      if (!needle) return true
      const haystack = [
        conv.title,
        conv.preview,
        conv.draft,
        conv.channel?.label,
        conv.channel?.detail,
        ...(conv.participants?.map((p) => p.name) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [conversations, filters, activeFilterId, query])

  const pinned = useMemo(() => filtered.filter((c) => c.pinned), [filtered])
  const unpinned = useMemo(() => filtered.filter((c) => !c.pinned), [filtered])

  const resolveActions = (conv: ConversationItem): readonly ConversationAction[] =>
    typeof actions === "function" ? actions(conv) : (actions ?? [])

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return
    const container = listRef.current
    if (!container) return
    const items = Array.from(container.querySelectorAll<HTMLButtonElement>("[data-conv-trigger]"))
    if (items.length === 0) return
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    if (currentIndex === -1) return
    event.preventDefault()
    let nextIndex = currentIndex
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length
    else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length
    else if (event.key === "Home") nextIndex = 0
    else if (event.key === "End") nextIndex = items.length - 1
    items[nextIndex]?.focus()
  }

  const renderRow = (conv: ConversationItem) => {
    const isSelected = conv.id === selectedId
    const hasUnread = (conv.unreadCount ?? 0) > 0
    const rowActions = resolveActions(conv)
    const timeText = conv.at !== undefined ? formatConversationTimestamp(conv.at, locale, now) : null

    const previewNode = conv.typing ? (
      <span className="fa-conv-preview-typing">{messages.typingPreview}</span>
    ) : conv.draft ? (
      <span className="fa-conv-preview-draft">{messages.draftPrefix(conv.draft)}</span>
    ) : conv.status === "failed" ? (
      <span className="fa-conv-preview-failed">
        <IconAlert aria-hidden />
        <span>{conv.preview || messages.failedPreview}</span>
      </span>
    ) : (
      <span className="fa-conv-preview-text">{conv.preview ?? ""}</span>
    )

    const rowInner = (
      <div
        className="fa-conv-row"
        data-selected={isSelected ? "" : undefined}
        data-unread={hasUnread ? "" : undefined}
        data-pinned={conv.pinned ? "" : undefined}
      >
        <button
          type="button"
          className="fa-conv-row-btn"
          data-conv-trigger=""
          aria-current={isSelected ? "true" : undefined}
          onClick={() => onSelect?.(conv)}
        >
          <ConversationAvatar conversation={conv} size="md" />
          <span className="fa-conv-row-body">
            <span className="fa-conv-row-top">
              <span className="fa-conv-title">{conv.title}</span>
              {timeText ? (
                <span className="fa-conv-time" data-numeric="">
                  {timeText}
                </span>
              ) : null}
            </span>
            <span className="fa-conv-row-bottom">
              <span className="fa-conv-preview">{previewNode}</span>
              <span className="fa-conv-indicators">
                {conv.pinned && pinnedDisplay === "section" ? (
                  <span className="fa-conv-icon-flag" role="img" aria-label={messages.pinnedLabel} title={messages.pinnedLabel}>
                    <IconPin aria-hidden />
                  </span>
                ) : null}
                {conv.muted ? (
                  <span className="fa-conv-icon-flag" role="img" aria-label={messages.mutedLabel} title={messages.mutedLabel}>
                    <IconBellOff aria-hidden />
                  </span>
                ) : null}
                {hasUnread ? (
                  <CountBadge
                    value={conv.unreadCount ?? 0}
                    tone={conv.muted ? "neutral" : "accent"}
                    aria-label={messages.unreadCount(conv.unreadCount ?? 0, locale)}
                  />
                ) : null}
              </span>
            </span>
          </span>
        </button>

        {rowActions.length > 0 ? (
          <div className="fa-conv-row-menu">
            <Menu.Root>
              <Menu.Trigger
                render={
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<IconMoreHorizontal />}
                    aria-label={messages.conversationActions(conv.title)}
                  />
                }
              />
              <Menu.Popup align="end">
                {rowActions.map((action) => (
                  <Menu.Item
                    key={action.id}
                    icon={action.icon}
                    tone={action.tone}
                    disabled={action.disabled}
                    onClick={() => action.onSelect(conv)}
                  >
                    {action.label}
                  </Menu.Item>
                ))}
              </Menu.Popup>
            </Menu.Root>
          </div>
        ) : null}
      </div>
    )

    if (rowActions.length === 0) return <div key={conv.id}>{rowInner}</div>

    return (
      <ContextMenu.Root key={conv.id}>
        <ContextMenu.Trigger>{rowInner}</ContextMenu.Trigger>
        <ContextMenu.Popup>
          {rowActions.map((action) => (
            <Menu.Item
              key={action.id}
              icon={action.icon}
              tone={action.tone}
              disabled={action.disabled}
              onClick={() => action.onSelect(conv)}
            >
              {action.label}
            </Menu.Item>
          ))}
        </ContextMenu.Popup>
      </ContextMenu.Root>
    )
  }

  return (
    <div {...rest} className={cx("fa-conv-list", className)}>
      <div className="fa-conv-list-header">
        <div className="fa-conv-list-heading">
          <h2 className="fa-conv-list-title">{title ?? messages.allConversationsHeading}</h2>
          {subtitle ? <p className="fa-conv-list-subtitle">{subtitle}</p> : null}
        </div>
        <div className="fa-conv-list-header-actions">
          {headerActions}
          {onCompose ? (
            <Tooltip content={messages.newConversation}>
              <Button
                size="sm"
                variant="soft"
                icon={<IconEdit />}
                aria-label={messages.newConversation}
                onClick={onCompose}
              />
            </Tooltip>
          ) : null}
        </div>
      </div>

      {searchable ? (
        <div className="fa-conv-search">
          <Input
            size="sm"
            value={query}
            onValueChange={setQuery}
            placeholder={messages.searchConversations}
            aria-label={messages.searchConversations}
            icon={<IconSearch />}
            clearable
            onClear={() => setQuery("")}
          />
        </div>
      ) : null}

      {filters && filters.length > 0 ? (
        <div className="fa-conv-filters" role="tablist" aria-label={messages.conversationsLabel}>
          {filters.map((item) => {
            const active = item.id === activeFilterId
            const count =
              item.count !== undefined
                ? item.count
                : item.matches
                  ? conversations.filter(item.matches).length
                  : undefined
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className="fa-conv-filter-pill"
                data-active={active ? "" : undefined}
                onClick={() => setActiveFilterId(item.id)}
              >
                <span>{item.label}</span>
                {count !== undefined && count > 0 ? (
                  <span className="fa-conv-filter-count" data-numeric="">
                    {count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}

      <div
        ref={listRef}
        className="fa-conv-scroll"
        data-scroll-container=""
        onKeyDown={handleListKeyDown}
      >
        {loading ? (
          <ConversationListSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          empty ?? (
            <EmptyState icon={<IconChat />}>
              {query.trim() ? messages.noMatchingConversations : messages.noConversations}
            </EmptyState>
          )
        ) : (
          <>
            {pinned.length > 0 && pinnedDisplay === "strip" ? (
              <div className="fa-conv-pinned-strip" aria-label={messages.pinnedHeading}>
                {pinned.map((conv) => {
                  const isSelected = conv.id === selectedId
                  const hasUnread = (conv.unreadCount ?? 0) > 0
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      data-conv-trigger=""
                      className="fa-conv-pin-tile"
                      data-selected={isSelected ? "" : undefined}
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => onSelect?.(conv)}
                    >
                      <span className="fa-conv-pin-avatar">
                        <ConversationAvatar conversation={conv} size="lg" />
                        {hasUnread ? (
                          <span
                            className="fa-conv-pin-unread"
                            role="img"
                            aria-label={messages.unreadCount(conv.unreadCount ?? 0, locale)}
                          />
                        ) : null}
                      </span>
                      <span className="fa-conv-pin-name">{conv.title}</span>
                    </button>
                  )
                })}
              </div>
            ) : null}

            {pinned.length > 0 && pinnedDisplay === "section" ? (
              <div className="fa-conv-group">
                <div className="fa-conv-group-label">{messages.pinnedHeading}</div>
                <div className="fa-conv-rows">{pinned.map(renderRow)}</div>
              </div>
            ) : null}

            {unpinned.length > 0 ? (
              <div className="fa-conv-group">
                {pinned.length > 0 && pinnedDisplay === "section" ? (
                  <div className="fa-conv-group-label">{messages.allConversationsHeading}</div>
                ) : null}
                <div className="fa-conv-rows">{unpinned.map(renderRow)}</div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

export interface ConversationListSkeletonProps {
  /** Number of placeholder rows to render. Default 6. */
  rows?: number
  /** Optional class name applied to the skeleton container. */
  className?: string
}

/** Skeleton placeholder matching `ConversationList` row geometry. */
export function ConversationListSkeleton({ rows = 6, className }: ConversationListSkeletonProps) {
  return (
    <div className={cx("fa-conv-rows", className)} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="fa-conv-row-skeleton">
          <AvatarSkeleton size="md" />
          <div className="fa-conv-row-skeleton-body">
            <div className="fa-conv-row-top">
              <Skeleton.Text width={index % 2 === 0 ? "58%" : "44%"} />
              <Skeleton.Text width="20%" />
            </div>
            <Skeleton.Text width={index % 3 === 0 ? "85%" : "68%"} />
          </div>
        </div>
      ))}
    </div>
  )
}
