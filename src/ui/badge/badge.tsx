import { useMessages } from "../../lib/i18n/index.js"
import { badgeMessages } from "./messages.js"
import type { ComponentProps, ReactNode } from "react"
import { IconSpinner } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { numberFormat } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { RelativeTime } from "../data-table/cells/relative-time.js"

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info"
export type BadgeSize = "sm" | "md"
/** What sits before the label: nothing, a solid dot, a hollow ring (paused), a pulsing
 *  dot (live / connecting) or a spinner (work in progress). */
export type BadgeMarker = "none" | "dot" | "ring" | "pulse" | "spinner"

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone
  size?: BadgeSize
  /** Leading marker. `dot` is the common case ("● Online"). */
  marker?: BadgeMarker
  /** Leading icon instead of a marker. Pass the icon without a size. */
  icon?: ReactNode
}

/**
 * A soft pill that labels state or category. Tone carries meaning (R3.3): status tones only
 * for status, accent for brand or selection, neutral for everything else.
 */
export function Badge({ tone = "neutral", size = "md", marker = "none", icon, className, children, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx("fa-badge", className)} data-tone={tone} data-size={size}>
      {icon ? <span className="fa-badge-icon">{icon}</span> : <BadgeMarkerGlyph marker={marker} />}
      <span className="fa-badge-label">{children}</span>
    </span>
  )
}

function BadgeMarkerGlyph({ marker }: { marker: BadgeMarker }) {
  if (marker === "none") return null
  if (marker === "spinner") return <IconSpinner className="fa-badge-spinner" />
  return <span className="fa-badge-dot" data-marker={marker} aria-hidden />
}

// ── Status ──────────────────────────────────────────────────────────────────

/** A connection or operational state shown by `StatusBadge`, `StatusDot` and tree rows. */
export type StatusKind =
  | "online"
  | "offline"
  | "warning"
  | "error"
  | "installing"
  | "maintenance"
  | "connecting"
  | "live"

interface StatusSpec {
  tone: BadgeTone
  marker: Exclude<BadgeMarker, "none">
  label: string
}

/** One definition of how each status looks, shared by badges, dots and the tree. */
function getSTATUS(messages: typeof badgeMessages.defaults): Record<StatusKind, StatusSpec> { return {
  online: { tone: "success", marker: "dot", label: messages.online },
  offline: { tone: "neutral", marker: "dot", label: messages.offline },
  warning: { tone: "warning", marker: "dot", label: messages.warning },
  error: { tone: "danger", marker: "dot", label: messages.error },
  installing: { tone: "info", marker: "spinner", label: messages.installing },
  maintenance: { tone: "neutral", marker: "ring", label: messages.maintenance },
  connecting: { tone: "info", marker: "pulse", label: messages.connecting },
  live: { tone: "success", marker: "pulse", label: messages.live },
} }
/** English defaults; rendered controls resolve their locale's messages. */
export const STATUS: Record<StatusKind, StatusSpec> = getSTATUS(badgeMessages.defaults)


export interface StatusBadgeProps extends Omit<BadgeProps, "tone" | "marker" | "icon"> {
  /** Current operation or connection status. */
  status: StatusKind
}

/** A status as a badge. The label defaults to the state name. */
export function StatusBadge({ status, children, ...rest }: StatusBadgeProps) {
 const messages = useMessages(badgeMessages)

  const spec = getSTATUS(messages)[status]
  return (
    <Badge {...rest} tone={spec.tone} marker={spec.marker} data-status={status}>
      {children ?? spec.label}
    </Badge>
  )
}

export interface StatusDotProps extends Omit<ComponentProps<"span">, "children"> {
  /** Current operation or connection status. */
  status: StatusKind
  /** Accessible name. Omit when a visible label already says the state. */
  label?: string
  /** Sit on the corner of an icon or avatar, ringed in the surface colour. */
  overlay?: boolean
}

/** The bare status dot: tree rows, dock icons, avatar presence, table cells. */
export function StatusDot({ status, label, overlay = false, className, ...rest }: StatusDotProps) {
 const messages = useMessages(badgeMessages)

  const spec = getSTATUS(messages)[status]
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
      className={cx("fa-status-dot", className)}
      data-tone={spec.tone}
      data-marker={spec.marker === "spinner" ? "pulse" : spec.marker}
      data-status={status}
      data-overlay={overlay ? "" : undefined}
    />
  )
}

// ── Counts ──────────────────────────────────────────────────────────────────

export interface CountBadgeProps extends Omit<ComponentProps<"span">, "children"> {
  /** Numeric count. Omit when passing a short non-numeric `label` (such as `"14m"`) or `icon` alone. */
  value?: number
  /** Short non-numeric text (such as `"14m"` for a countdown). Takes precedence over `value` when set. */
  label?: string
  /** Optional leading icon (such as a lock), sized to the badge. */
  icon?: ReactNode
  /** Above this, show "max+". */
  max?: number
  tone?: Extract<BadgeTone, "neutral" | "accent" | "success" | "warning" | "danger">
  /**
   * It sits on another element's corner (an avatar, a rail or dock icon, an entity tile):
   * a solid fill and a ring in the colour beneath, never the soft tint. Position it from
   * the outside.
   */
  overlay?: boolean
}

/** The text a CountBadge shows for `value`: locale digits, and "max+" above `max`. Quiet trailing figures pass no cap (`Infinity`); a badge caps so its pill stays short. */
export function countText(value: number, locale: string, max = 999): string {
  const number = numberFormat(locale)
  return value > max ? `${number.format(max)}+` : number.format(value)
}

/** A number or short status overlay beside a navigation item or on a corner (avatar, tile, icon). Tabular figures. */
export function CountBadge({ value, label, icon, max = 999, tone = "neutral", overlay = false, className, ...rest }: CountBadgeProps) {
  const locale = useLocale()
  const text = label !== undefined ? label : value !== undefined ? countText(value, locale, max) : ""
  // An overlay is drawn by CSS from data-count: a mark on another control's face (an avatar,
  // a rail icon, a tile), which says the count in its own name; text there would have to be
  // repeated in that name (WCAG 2.5.3). Beside a label, the count is text and part of the name.
  return (
    <span
      {...rest}
      className={cx("fa-count", className)}
      data-tone={tone}
      data-overlay={overlay ? "" : undefined}
      data-count={overlay && text ? text : undefined}
      data-icon-only={icon && !text ? "" : undefined}
      data-numeric
    >
      {icon ? (
        <span className="fa-count-icon" aria-hidden>
          {icon}
        </span>
      ) : null}
      {overlay ? null : text}
    </span>
  )
}

export interface NotificationDotProps extends Omit<ComponentProps<"span">, "children"> {
  /** Accessible name, e.g. "3 unread notifications". */
  label: string
  tone?: Extract<BadgeTone, "accent" | "danger">
}

/** A small dot on the corner of an icon button (unread notifications). The parent must be
 *  positioned. */
export function NotificationDot({ label, tone = "accent", className, ...rest }: NotificationDotProps) {
  return <span role="img" aria-label={label} {...rest} className={cx("fa-notify-dot", className)} data-tone={tone} />
}

// ── Freshness chip ──────────────────────────────────────────────────────────

export interface FreshnessChipProps extends Omit<ComponentProps<"span">, "children"> {
  /** Timestamp of the latest sync or calculation; ticks on the shared clock with an absolute tooltip. */
  at: Date | number | string | null | undefined
  /** Leading word before the relative time. Defaults to localized `"Updated"`; pass `null` or `""` for time only. */
  label?: ReactNode
  /** Operational status dot shown before the text. Default: `"online"` (solid green dot); use `"live"` for pulsing. */
  status?: StatusKind
  /** Chip height and text scale. Default: `"sm"`. */
  size?: BadgeSize
}

/**
 * Compact header/status freshness indicator combining a status dot with a live ticking
 * relative timestamp ("● Updated 2 h ago").
 */
export function FreshnessChip({
  at,
  label,
  status = "online",
  size = "sm",
  className,
  ...rest
}: FreshnessChipProps) {
  const messages = useMessages(badgeMessages)
  const prefix = label === undefined ? messages.updated : label
  return (
    <span
      {...rest}
      className={cx("fa-freshness-chip", className)}
      data-size={size}
      data-status={status}
    >
      <StatusDot status={status} />
      <span className="fa-freshness-chip-text" data-numeric="">
        {prefix ? (
          <>
            <span>{prefix}</span>{" "}
          </>
        ) : null}
        <RelativeTime value={at} />
      </span>
    </span>
  )
}
