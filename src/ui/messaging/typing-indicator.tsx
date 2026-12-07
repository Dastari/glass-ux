import type { ComponentProps } from "react"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Avatar } from "../avatar/index.js"
import { messagingMessages } from "./messages.js"
import type { MessagingParticipant } from "./types.js"

export interface TypingIndicatorProps extends Omit<ComponentProps<"div">, "children"> {
  /** People currently typing. When empty, nothing renders unless `showWhenEmpty` is true. */
  participants?: readonly MessagingParticipant[]
  /** Render the bare 3-dot bubble even when `participants` is empty. Default false. */
  showWhenEmpty?: boolean
  /** Optional custom status label overriding the localized default. */
  label?: string
}

/**
 * Animated three-dot glass bubble indicating one or more people are composing a reply.
 * Honours reduced motion and `data-motion="still"`.
 */
export function TypingIndicator({
  participants = [],
  showWhenEmpty = false,
  label,
  className,
  ...rest
}: TypingIndicatorProps) {
  const messages = useMessages(messagingMessages)
  const locale = useLocale()

  if (participants.length === 0 && !showWhenEmpty) return null

  const first = participants[0]
  const resolvedLabel =
    label ??
    (participants.length === 1 && first
      ? messages.typingOne(first.name)
      : participants.length > 1
        ? messages.typingMany(participants.length, locale)
        : messages.typingAnonymous)

  return (
    <div
      {...rest}
      className={cx("fa-msg-typing-row", className)}
      role="status"
      aria-live="polite"
      aria-label={resolvedLabel}
    >
      {first ? (
        <span className="fa-msg-avatar-gutter">
          <Avatar name={first.name} src={first.avatarSrc} size="xs" decorative />
        </span>
      ) : null}
      <div className="fa-msg-typing-col">
        <span className="fa-msg-typing-bubble glass-control" aria-hidden="true">
          <span className="fa-msg-typing-dot" />
          <span className="fa-msg-typing-dot" />
          <span className="fa-msg-typing-dot" />
        </span>
        {participants.length > 0 ? (
          <span className="fa-msg-typing-caption" aria-hidden="true">
            {resolvedLabel}
          </span>
        ) : null}
      </div>
    </div>
  )
}
