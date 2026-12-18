import { useScreenPresentation } from "../../lib/use-screen-presentation.js"
import { useRef, type ComponentProps, type ReactNode } from "react"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { remPx } from "../../lib/rem.js"
import { useElementSize } from "../../lib/use-element-size.js"
import { Sheet } from "../sheet/index.js"
import { messagingMessages } from "./messages.js"

const INLINE_DETAILS_REM = 68

export interface MessengerLayoutProps extends Omit<ComponentProps<"div">, "children"> {
  /** Default auto selects a screen-wide conversation on a phone, including a sole-child Surface wrapper. */
  presentation?: "auto" | "framed" | "fullscreen"
  /** Conversation list rail (start pane). */
  list: ReactNode
  /** Active thread stage (header, transcript, composer) or empty state. */
  thread: ReactNode
  /** Optional conversation details / info inspector (end pane on wide screens, sheet on narrow). */
  details?: ReactNode
  /** Whether a conversation is currently open; controls single-pane drill-down on narrow containers. */
  hasActiveConversation?: boolean
  /** Whether the details pane / sheet is open. */
  detailsOpen?: boolean
  /** Called when the details sheet requests closing. */
  onDetailsOpenChange?: (open: boolean) => void
  /** Title shown in the mobile details sheet header. Defaults to localized "Details". */
  detailsTitle?: string
  /** Optional accessible label for the messenger landmark. */
  "aria-label"?: string
}

/**
 * Adaptive three-region instant messaging shell: conversation rail on the start edge,
 * active thread stage in the centre, and an optional details inspector on the end edge.
 * Below `50rem` it collapses cleanly into single-pane mobile drill-down (`list` ↔ `thread`),
 * and below `68rem` the details panel opens as an end-edge `Sheet` so the transcript never
 * gets squeezed.
 */
export function MessengerLayout({
  presentation = "auto",
  list,
  thread,
  details,
  hasActiveConversation = true,
  detailsOpen = false,
  onDetailsOpenChange,
  detailsTitle,
  className,
  "aria-label": ariaLabel,
  ...rest
}: MessengerLayoutProps) {
  const messages = useMessages(messagingMessages)
  const rootRef = useRef<HTMLDivElement>(null)
  const screen = useScreenPresentation(presentation, rootRef, "messenger")
  const { width } = useElementSize(rootRef)
  const inlineDetails = width === 0 || width >= remPx() * INLINE_DETAILS_REM
  const showInlineDetails = Boolean(details && detailsOpen && inlineDetails)
  const showSheetDetails = Boolean(details && detailsOpen && !inlineDetails)

  return (
    <div
      {...rest}
      ref={rootRef}
      data-screen={screen ? "" : undefined}
      className={cx("fa-messenger", className)}
      data-active-thread={hasActiveConversation ? "" : undefined}
      data-details-open={showInlineDetails ? "" : undefined}
      aria-label={ariaLabel}
    >
      <aside className="fa-messenger-rail" aria-label={messages.conversationsLabel}>
        {list}
      </aside>
      <section className="fa-messenger-stage" aria-label={messages.transcriptLabel}>
        {thread}
      </section>
      {showInlineDetails ? (
        <aside
          className="fa-messenger-details"
          aria-label={detailsTitle ?? messages.conversationDetails}
        >
          {details}
        </aside>
      ) : null}
      {details && !inlineDetails ? (
        <Sheet.Root
          open={showSheetDetails}
          onOpenChange={(next) => onDetailsOpenChange?.(next)}
          side="end"
        >
          <Sheet.Popup
            size="sm"
            className="fa-messenger-details-sheet"
            aria-label={detailsTitle ?? messages.conversationDetails}
          >
            <Sheet.Header title={detailsTitle ?? messages.detailsTitle} />
            <Sheet.Body>{details}</Sheet.Body>
          </Sheet.Popup>
        </Sheet.Root>
      ) : null}
    </div>
  )
}
