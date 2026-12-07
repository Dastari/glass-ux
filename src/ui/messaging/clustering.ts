import { dateTimeFormat } from "../../lib/locale/intl.js"
import type { messagingMessages } from "./messages.js"
import type { BurstPosition, MessageBurst, MessageItem, MessageTimelineEntry } from "./types.js"

/** Default gap (5 minutes) within which consecutive messages from the same sender cluster into one burst. */
export const DEFAULT_BURST_WINDOW_MS = 5 * 60 * 1000

/** Parse a message timestamp into a valid Date (falling back to epoch 0 on invalid input). */
export function toDate(value: Date | number | string): Date {
  if (value instanceof Date) return value
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? new Date(0) : d
}

/** Local calendar day key (`YYYY-MM-DD`). */
export function dayKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/** Format a message's short wall-clock time (e.g. "8:11 pm") using cached Intl.DateTimeFormat. */
export function formatMessageTime(value: Date | number | string, locale: string): string {
  return dateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(toDate(value))
}

/** Format a conversation list timestamp: time if today, weekday if within 6 days, day + short month otherwise. */
export function formatConversationTimestamp(
  value: Date | number | string,
  locale: string,
  now: Date = new Date(),
): string {
  const date = toDate(value)
  if (dayKeyOf(date) === dayKeyOf(now)) {
    return formatMessageTime(date, locale)
  }
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86_400_000)
  if (diffDays >= 0 && diffDays < 6) {
    return dateTimeFormat(locale, { weekday: "short" }).format(date)
  }
  if (date.getFullYear() === now.getFullYear()) {
    return dateTimeFormat(locale, { day: "numeric", month: "short" }).format(date)
  }
  return dateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(date)
}

/** Format a day divider label ("Today", "Yesterday", or localized date). */
export function formatMessageDay(
  date: Date,
  locale: string,
  messages: typeof messagingMessages.defaults,
  now: Date = new Date(),
): string {
  const key = dayKeyOf(date)
  if (key === dayKeyOf(now)) return messages.today
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (key === dayKeyOf(yesterday)) return messages.yesterday
  const sameYear = date.getFullYear() === now.getFullYear()
  return dateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date)
}

/**
 * True when text contains only 1–3 pictographic emoji (and whitespace/joiners) so a bubble
 * can render them large without chrome, matching iMessage.
 */
export function isEmojiOnly(text: string | undefined): boolean {
  if (!text) return false
  const trimmed = text.trim()
  if (!trimmed || trimmed.length > 24) return false
  // Strip emoji sequences and whitespace; if anything remains, it has normal text.
  const withoutEmoji = trimmed.replace(
    /(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*|\s+)/gu,
    "",
  )
  if (withoutEmoji.length > 0) return false
  const matches = trimmed.match(
    /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*|\s+/gu,
  )
  const count = (matches ?? []).filter((part) => part.trim().length > 0).length
  return count >= 1 && count <= 3
}

/** Options for `clusterMessages`. */
export interface ClusterMessagesOptions {
  /** Maximum gap in milliseconds between messages in the same burst. Default 5 minutes. */
  burstWindowMs?: number
  /** Explicit message ID before which to place the "New messages" divider. */
  unreadDividerBeforeId?: string | null
}

/**
 * Group chronological messages into day dividers, an optional unread divider, system events,
 * and clustered bursts with per-bubble corner positions (`single | first | middle | last`).
 */
export function clusterMessages(
  messages: readonly MessageItem[],
  options: ClusterMessagesOptions = {},
): readonly MessageTimelineEntry[] {
  const burstWindowMs = options.burstWindowMs ?? DEFAULT_BURST_WINDOW_MS
  const unreadBeforeId =
    options.unreadDividerBeforeId !== undefined
      ? options.unreadDividerBeforeId
      : (messages.find((m) => m.unread)?.id ?? null)

  const entries: MessageTimelineEntry[] = []
  let currentDayKey: string | null = null
  let openBurst: {
    direction: "incoming" | "outgoing"
    senderId: string | undefined
    channelId: string | undefined
    lastAtMs: number
    items: MessageItem[]
  } | null = null

  const flushBurst = () => {
    if (!openBurst || openBurst.items.length === 0) {
      openBurst = null
      return
    }
    const items = openBurst.items
    const positioned = items.map((message, index) => {
      let position: BurstPosition
      if (items.length === 1) position = "single"
      else if (index === 0) position = "first"
      else if (index === items.length - 1) position = "last"
      else position = "middle"
      return { message, position }
    })
    const first = items[0]!
    const burst: MessageBurst = {
      id: first.id,
      direction: openBurst.direction,
      sender: first.sender,
      channel: first.channel,
      items: positioned,
    }
    entries.push({ kind: "burst", id: `burst-${burst.id}`, burst })
    openBurst = null
  }

  for (const message of messages) {
    const date = toDate(message.at)
    const dayKey = dayKeyOf(date)

    if (dayKey !== currentDayKey) {
      flushBurst()
      currentDayKey = dayKey
      entries.push({ kind: "day", id: `day-${dayKey}`, date })
    }

    if (unreadBeforeId && message.id === unreadBeforeId) {
      flushBurst()
      entries.push({ kind: "unread", id: `unread-${message.id}` })
    }

    if (message.direction === "system") {
      flushBurst()
      entries.push({ kind: "system", id: `sys-${message.id}`, message })
      continue
    }

    const atMs = date.getTime()
    const senderId = message.sender?.id
    const channelId = message.channel?.id
    const canJoin =
      openBurst !== null &&
      openBurst.direction === message.direction &&
      openBurst.senderId === senderId &&
      openBurst.channelId === channelId &&
      atMs - openBurst.lastAtMs <= burstWindowMs &&
      !message.deleted &&
      !openBurst.items[openBurst.items.length - 1]?.deleted

    if (canJoin && openBurst) {
      openBurst.items.push(message)
      openBurst.lastAtMs = atMs
    } else {
      flushBurst()
      openBurst = {
        direction: message.direction,
        senderId,
        channelId,
        lastAtMs: atMs,
        items: [message],
      }
    }
  }

  flushBurst()
  return entries
}
