import { useMessages } from "../../lib/i18n/index.js"
import { actionsMessages } from "./messages.js"
import { Button as BaseButton } from "@base-ui/react/button"
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { createPortal, flushSync } from "react-dom"
import type { ResolvedAction, ResolvedGroup } from "../../lib/actions/actions.js"
import { createRowSwipe, type RowSwipeController, type SwipeSide } from "../../lib/row-swipe.js"
import { Tooltip } from "../tooltip/index.js"
import type { ActionRunHandler } from "./action-menu.js"
import { useActionRunner } from "./action-provider.js"
import type { SwipeActions } from "./swipe-types.js"

/** What the row's ⋯ menu holds: the swipe shows a few of the same actions. */
export interface SwipeContent<T> {
  groups: ResolvedGroup<T>[]
  targets: readonly T[]
  /** The row's name, for the revealed group: "Actions for NST-C106". */
  label: string
}

export interface RowSwipeProps<T> {
  /** The element that hears the touches: a list's scroller, or one row's frame. */
  root: RefObject<HTMLElement | null>
  /** The row under a touch, or null where a swipe must not start. */
  rowOf: (target: Element) => HTMLElement | null
  swipe: SwipeActions
  resolve: (row: HTMLElement) => SwipeContent<T> | null
  /** Runs a chosen action in place of the shared runner. */
  onRun?: ActionRunHandler<T> | undefined
  /** `gridcell` inside a grid's row, which names it: a cell is read by its content. */
  role?: "group" | "gridcell"
}

function pick<T>(content: SwipeContent<T> | null, ids: readonly string[] | undefined): ResolvedAction<T>[] {
  if (!content || !ids?.length) return []
  const all = content.groups.flatMap((group) => group.actions)
  return ids.flatMap((id) => all.find((action) => action.id === id && !action.children.length && action.definition.run) ?? [])
}

/**
 * Swipe actions for a list: one instance whatever its length, and only the open row's buttons
 * exist. They are placed inside the row, just past its edge, and slide in with it. Internal to
 * ListRow and DataTable, which load it on demand and always draw the same actions as a menu.
 */
export default function RowSwipe<T>({ root, rowOf, swipe, resolve, onRun, role = "group" }: RowSwipeProps<T>) {
  const messages = useMessages(actionsMessages)
  const { start } = useActionRunner()
  const [open, setOpen] = useState<{ row: HTMLElement; side: SwipeSide } | null>(null)
  const tray = useRef<HTMLDivElement>(null)
  const controller = useRef<RowSwipeController | null>(null)
  const latest = useRef({ rowOf, swipe, resolve })
  useLayoutEffect(() => {
    latest.current = { rowOf, swipe, resolve }
    controller.current?.prune()
  })

  useEffect(() => {
    if (!root.current) return
    const created = createRowSwipe(root.current, {
      rowOf: (target) => latest.current.rowOf(target),
      offers: (row, side) => pick(latest.current.resolve(row), latest.current.swipe[side]).length > 0,
      show: (row, side) => {
        flushSync(() => setOpen({ row, side }))
        return tray.current
      },
      hide: () => setOpen(null),
    })
    controller.current = created
    return () => {
      controller.current = null
      created.destroy()
    }
  }, [root])

  if (!open) return null
  const content = resolve(open.row)
  const actions = pick(content, swipe[open.side])
  if (!content) return null
  return createPortal(
    <div ref={tray} role={role} aria-label={role === "group" ? messages.actionsFor(content.label) : undefined} className="fa-swipe-tray" data-side={open.side} data-dt-interactive="">
      {actions.map((action) => {
        const Icon = action.definition.icon
        const button = (
          <BaseButton
            key={action.id}
            className="fa-swipe-action"
            data-tone={action.definition.group === "danger" ? "danger" : action.definition.primary ? "accent" : undefined}
            disabled={Boolean(action.disabledReason)}
            focusableWhenDisabled
            aria-description={action.disabledReason ?? undefined}
            onClick={() => {
              controller.current?.close()
              // The menu's surface: a swipe is a shortcut to it, so an action cannot tell them apart.
              if (onRun) onRun(action, content.targets, "menu")
              else void start(action, content.targets, "menu")
            }}
          >
            {Icon ? <Icon /> : null}
            <span className="fa-swipe-action-label">{action.label}</span>
          </BaseButton>
        )
        return action.disabledReason ? (
          <Tooltip key={action.id} content={action.disabledReason}>
            {button}
          </Tooltip>
        ) : (
          button
        )
      })}
    </div>,
    open.row,
  )
}
