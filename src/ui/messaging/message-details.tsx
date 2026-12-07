import type { ComponentProps, ReactNode } from "react"
import { IconDownload } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Avatar, AvatarGroup } from "../avatar/index.js"
import { Badge } from "../badge/index.js"
import { formatBytes } from "../byte-size-field/bytes.js"
import { FileIcon } from "../file-icon/index.js"
import { messagingMessages } from "./messages.js"
import type { MessageAttachment, MessagingChannel, MessagingParticipant } from "./types.js"

/** A key-value metadata row shown in `MessageDetails`. */
export interface MessageDetailRow {
  /** Row label (e.g. "Phone", "Channel", "Timezone"). */
  label: string
  /** Formatted value. */
  value: ReactNode
}

export interface MessageDetailsProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** Conversation or contact title. */
  title: string
  /** Optional subtitle under the title. */
  subtitle?: string
  /** Participants in the conversation. */
  participants?: readonly MessagingParticipant[]
  /** Explicit avatar override when `participants` is omitted. */
  avatarSrc?: string
  /** Active channel badge. */
  channel?: MessagingChannel
  /** Quick action buttons rendered directly below the profile header (e.g. Mute, Search, Archive). */
  quickActions?: ReactNode
  /** Key-value metadata rows (e.g. phone number, routing status). */
  metadata?: readonly MessageDetailRow[]
  /** Shared images shown as a clickable thumbnail grid. */
  sharedMedia?: readonly MessageAttachment[]
  /** Shared files shown as a compact downloadable list. */
  sharedFiles?: readonly MessageAttachment[]
  /** Invoked when a shared media thumbnail or file row is clicked. */
  onOpenAttachment?: (attachment: MessageAttachment) => void
  /** Extra custom sections rendered at the bottom of the inspector. */
  footer?: ReactNode
}

/**
 * Conversation details inspector for the end pane of `MessengerLayout` (or a mobile `Sheet`):
 * participant identity, quick actions, routing metadata, member roster, shared media grid,
 * and shared files list.
 */
export function MessageDetails({
  title,
  subtitle,
  participants = [],
  avatarSrc,
  channel,
  quickActions,
  metadata = [],
  sharedMedia = [],
  sharedFiles = [],
  onOpenAttachment,
  footer,
  className,
  ...rest
}: MessageDetailsProps) {
  const t = useMessages(messagingMessages)
  const locale = useLocale()
  const first = participants[0]
  const isGroup = participants.length > 1

  return (
    <div {...rest} className={cx("fa-msg-details", className)} data-scroll-container="">
      <div className="fa-msg-details-hero">
        {isGroup ? (
          <AvatarGroup
            people={participants.map((p) => ({ name: p.name, src: p.avatarSrc }))}
            max={4}
            size="lg"
          />
        ) : (
          <Avatar
            name={first?.name ?? title}
            src={first?.avatarSrc ?? avatarSrc}
            presence={first?.presence}
            size="xl"
            decorative
          />
        )}
        <h3 className="fa-msg-details-name">{title}</h3>
        {subtitle ? <p className="fa-msg-details-sub">{subtitle}</p> : null}
        {channel ? (
          <Badge size="sm" tone={channel.tone ?? "neutral"} icon={channel.icon}>
            {channel.detail ? `${channel.label} · ${channel.detail}` : channel.label}
          </Badge>
        ) : null}
        {quickActions ? <div className="fa-msg-details-actions">{quickActions}</div> : null}
      </div>

      {metadata.length > 0 ? (
        <dl className="fa-msg-details-dl">
          {metadata.map((row) => (
            <div key={row.label} className="fa-msg-details-dl-row">
              <dt className="fa-msg-details-dt">{row.label}</dt>
              <dd className="fa-msg-details-dd">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {isGroup ? (
        <section className="fa-msg-details-section">
          <h4 className="fa-msg-details-heading">{t.participantsHeading}</h4>
          <ul className="fa-msg-details-roster">
            {participants.map((person) => (
              <li key={person.id} className="fa-msg-details-person">
                <Avatar
                  name={person.name}
                  src={person.avatarSrc}
                  presence={person.presence}
                  size="sm"
                  decorative
                />
                <span className="fa-msg-details-person-meta">
                  <span className="fa-msg-details-person-name">{person.name}</span>
                  {person.detail ? (
                    <span className="fa-msg-details-person-detail">{person.detail}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {sharedMedia.length > 0 ? (
        <section className="fa-msg-details-section">
          <h4 className="fa-msg-details-heading">{t.sharedMediaHeading}</h4>
          <div className="fa-msg-details-media">
            {sharedMedia.map((att) => (
              <button
                key={att.id}
                type="button"
                className="fa-msg-details-media-btn"
                aria-label={t.openImage(att.alt ?? att.name)}
                onClick={() => onOpenAttachment?.(att)}
              >
                <img
                  src={att.previewUrl ?? att.url}
                  alt={att.alt ?? att.name}
                  className="fa-msg-details-media-img"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {sharedFiles.length > 0 ? (
        <section className="fa-msg-details-section">
          <h4 className="fa-msg-details-heading">{t.sharedFilesHeading}</h4>
          <div className="fa-msg-details-files">
            {sharedFiles.map((att) => (
              <a
                key={att.id}
                className="fa-msg-details-file"
                href={att.url ?? "#"}
                download={att.url ? att.name : undefined}
                onClick={(event) => {
                  if (!att.url) {
                    event.preventDefault()
                    onOpenAttachment?.(att)
                  }
                }}
              >
                <FileIcon name={att.name} mime={att.mimeType} className="fa-msg-details-file-icon" aria-hidden />
                <span className="fa-msg-details-file-meta">
                  <span className="fa-msg-details-file-name">{att.name}</span>
                  {att.sizeBytes !== undefined ? (
                    <span className="fa-msg-details-file-size" data-numeric="">
                      {formatBytes(att.sizeBytes, { locale })}
                    </span>
                  ) : null}
                </span>
                <IconDownload className="fa-msg-details-file-dl" aria-hidden />
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {footer}
    </div>
  )
}
