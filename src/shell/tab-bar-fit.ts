/**
 * Which tabs move into the TabBar's More sheet. Pure, so it can be tested without layout: the
 * bar measures its width and hands the numbers here.
 */

/** A tab that can move into More. */
export interface TabBarFitEntry {
  id: string
  /** It must stay in the bar: the current destination, or the last one chosen from More. */
  pinned: boolean
}

export interface TabBarFitInput {
  /** The list's width. */
  room: number
  /** The gap between tabs. */
  gap: number
  /** The narrowest a tab can be: `tabBarMin`. */
  tabMin: number
  /** The most tabs the bar shows, More included. */
  maxItems: number
  /** Tabs that never move: anything that is not a TabBar.Item, and a More written by the host. */
  fixed: number
  /** A More written by the host is among `fixed`, so a new one is not needed. */
  hasMore: boolean
  /** The tabs, in document order. */
  entries: readonly TabBarFitEntry[]
}

/** The ids that do not fit, in document order; empty when every tab does. At least one tab stays beside More. */
export function tabBarOverflow({ room, gap, tabMin, maxItems, fixed, hasMore, entries }: TabBarFitInput): string[] {
  // Half a pixel for sub-pixel rounding at UI scales.
  const capacity = Math.min(maxItems, Math.floor((room + gap + 0.5) / (tabMin + gap)))
  if (entries.length + fixed <= capacity) return []
  const count = Math.max(1, capacity - fixed - (hasMore ? 0 : 1))
  const pinned = entries.filter((entry) => entry.pinned)
  const rest = entries.filter((entry) => !entry.pinned)
  const shown = new Set([...pinned, ...rest].slice(0, count).map((entry) => entry.id))
  return entries.filter((entry) => !shown.has(entry.id)).map((entry) => entry.id)
}

/** The smallest a label is drawn to fit its tab, in CSS pixels; below it, it ends in an ellipsis. */
export const TAB_LABEL_MIN_PX = 10
/** Room kept beside a fitted label, which also absorbs the rounding of its measured width. */
const LABEL_SLACK_PX = 2

/**
 * The narrowest a tab can be: a touch target, or its label at the smallest readable size. Never
 * more than the full capsule, where a longer label ends in an ellipsis.
 */
export function tabBarMin({ target, capsule, label, size }: { target: number; capsule: number; label: number; size: number }): number {
  const smallest = size > TAB_LABEL_MIN_PX ? (label * TAB_LABEL_MIN_PX) / size : label
  return Math.max(target, Math.min(capsule, smallest + LABEL_SLACK_PX))
}

/** The type size that fits the widest label into a tab, no larger than its own size. */
export function tabBarLabelSize({ tab, label, size }: { tab: number; label: number; size: number }): number {
  if (!label || label + LABEL_SLACK_PX <= tab) return size
  return Math.min(size, Math.max(TAB_LABEL_MIN_PX, Math.floor(((size * (tab - LABEL_SLACK_PX)) / label) * 10) / 10))
}
