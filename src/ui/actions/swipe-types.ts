/**
 * Actions a sideways swipe reveals beside a row, by id from the row's own ActionSet. A swipe is
 * a shortcut to the ⋯ menu: every action stays there, and a swipe never runs one by itself.
 * One or two actions a side leave room for the row. An id the row's menu does not offer (hidden
 * for that row, restricted to other surfaces, or a submenu) is left out.
 */
export interface SwipeActions {
  /** Revealed at the row's start by a swipe towards its end (left to right in English). */
  start?: readonly string[]
  /** Revealed at the row's end by a swipe towards its start (right to left in English). */
  end?: readonly string[]
}

/** Whether there is anything to swipe for. */
export const hasSwipeActions = (swipe: SwipeActions | undefined): swipe is SwipeActions =>
  Boolean(swipe?.start?.length || swipe?.end?.length)
