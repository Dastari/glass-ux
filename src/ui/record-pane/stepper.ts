import { useCallback, useMemo, useRef } from "react"

/** Where the open record sits in an order, and how to move through it. RecordPane's `stepper`. */
export interface RecordStepper {
  /** The open record's place, from 0; -1 when it is not in the order. */
  index: number
  /** Records in the order. */
  total: number
  hasPrevious: boolean
  hasNext: boolean
  /** Opens the record before the open one. */
  previous: () => void
  /** Opens the record after the open one. */
  next: () => void
  /**
   * Opens the record after `id` (or before it, at the end; or none) in the order as it is now.
   * Call it before applying an action that may move the record out of the order, such as
   * signing it off in an "Awaiting sign-off" view: afterwards it would have no place to step from.
   */
  advance: (id: string) => void
}

/**
 * Step through records in the order a collection shows them: `ids` in that order, the open
 * record's id (or null) and a callback that opens a record (null closes). Previous and next stop
 * at the ends.
 *
 * @example
 * const stepper = useRecordStepper(page.rows.map((row) => row.id), openId, setOpenId)
 * <RecordPane stepper={stepper} actions={[{ id: "approve", label: "Approve", shortcut: "a", onRun: () => { stepper.advance(open.id); approve(open) } }]} …>
 */
export function useRecordStepper(ids: readonly string[], openId: string | null, onOpen: (id: string | null) => void): RecordStepper {
  const index = openId === null ? -1 : ids.indexOf(openId)
  const latest = useRef({ ids, index, onOpen })
  latest.current = { ids, index, onOpen }
  const go = useCallback((offset: number) => {
    const { ids, index, onOpen } = latest.current
    const target = index < 0 ? undefined : ids[index + offset]
    if (target !== undefined) onOpen(target)
  }, [])
  const previous = useCallback(() => go(-1), [go])
  const next = useCallback(() => go(1), [go])
  const advance = useCallback((id: string) => {
    const { ids, onOpen } = latest.current
    const at = ids.indexOf(id)
    onOpen(at < 0 ? null : (ids[at + 1] ?? ids[at - 1] ?? null))
  }, [])
  return useMemo(
    () => ({ index, total: ids.length, hasPrevious: index > 0, hasNext: index >= 0 && index < ids.length - 1, previous, next, advance }),
    [index, ids.length, previous, next, advance],
  )
}
