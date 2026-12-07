import type { ComponentProps, ReactNode } from "react"
import { IconArrowLeft, IconInfo, IconSearch } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { Avatar, AvatarGroup } from "../avatar/index.js"
import { Badge } from "../badge/index.js"
import { Button } from "../button/index.js"
import { Tooltip } from "../tooltip/index.js"
import { messagingMessages } from "./messages.js"
import type { MessagingChannel, MessagingParticipant } from "./types.js"

export interface MessageHeaderProps extends Omit<ComponentProps<"header">, "title" | "children"> {
  /** Contact or group conversation title. */
  title: string
  /** Optional subtitle (e.g. presence, phone number, or participant summary). */
  subtitle?: ReactNode
  /** Conversation participants; renders a single `Avatar` or stacked `AvatarGroup`. */
  participants?: readonly MessagingParticipant[]
  /** Explicit avatar image when `participants` is omitted. */
  avatarSrc?: string
  /** Channel or transport badge (e.g. SMS). */
  channel?: MessagingChannel
  /** Back button callback for narrow single-pane navigation. */
  onBack?: () => void
  /** Force showing the back button even on wide containers. Default false (auto on narrow). */
  alwaysShowBack?: boolean
  /** Toggle handler for in-thread search. */
  onSearchToggle?: () => void
  /** Whether in-thread search is open. */
  searchOpen?: boolean
  /** Toggle handler for the details/info pane. */
  onDetailsToggle?: () => void
  /** Whether the details pane is currently open. */
  detailsOpen?: boolean
  /** Additional trailing actions (e.g. call, menu). */
  actions?: ReactNode
}

/**
 * Floating glass thread header displaying the participant identity, channel pill,
 * responsive back navigation, in-thread search toggle, and details inspector toggle.
 */
export function MessageHeader({
  title,
  subtitle,
  participants,
  avatarSrc,
  channel,
  onBack,
  alwaysShowBack = false,
  onSearchToggle,
  searchOpen = false,
  onDetailsToggle,
  detailsOpen = false,
  actions,
  className,
  ...rest
}: MessageHeaderProps) {
  const messages = useMessages(messagingMessages)
  const first = participants?.[0]
  const isGroup = (participants?.length ?? 0) > 1

  return (
    <header {...rest} className={cx("fa-msg-header glass-overlay", className)}>
      <div className="fa-msg-header-start">
        {onBack ? (
          <Tooltip content={messages.backToConversations}>
            <Button
              size="sm"
              variant="ghost"
              icon={<IconArrowLeft />}
              aria-label={messages.backToConversations}
              className={cx("fa-msg-header-back", alwaysShowBack && "fa-msg-header-back-always")}
              onClick={onBack}
            />
          </Tooltip>
        ) : null}
        <div className="fa-msg-header-avatar">
          {isGroup && participants ? (
            <AvatarGroup
              people={participants.map((p) => ({ name: p.name, src: p.avatarSrc }))}
              max={3}
              size="sm"
            />
          ) : (
            <Avatar
              name={first?.name ?? title}
              src={first?.avatarSrc ?? avatarSrc}
              presence={first?.presence}
              size="sm"
              decorative
            />
          )}
        </div>
        <div className="fa-msg-header-identity">
          <div className="fa-msg-header-title-row">
            <h2 className="fa-msg-header-title">{title}</h2>
            {channel ? (
              <Badge size="sm" tone={channel.tone ?? "neutral"} icon={channel.icon}>
                {channel.label}
              </Badge>
            ) : null}
          </div>
          {subtitle ? <p className="fa-msg-header-subtitle">{subtitle}</p> : null}
        </div>
      </div>

      <div className="fa-msg-header-actions">
        {onSearchToggle ? (
          <Tooltip content={messages.searchInConversation}>
            <Button
              size="sm"
              variant={searchOpen ? "soft" : "ghost"}
              icon={<IconSearch />}
              aria-label={messages.searchInConversation}
              aria-pressed={searchOpen}
              onClick={onSearchToggle}
            />
          </Tooltip>
        ) : null}
        {actions}
        {onDetailsToggle ? (
          <Tooltip content={messages.conversationDetails}>
            <Button
              size="sm"
              variant={detailsOpen ? "soft" : "ghost"}
              icon={<IconInfo />}
              aria-label={messages.conversationDetails}
              aria-pressed={detailsOpen}
              onClick={onDetailsToggle}
            />
          </Tooltip>
        ) : null}
      </div>
    </header>
  )
}
