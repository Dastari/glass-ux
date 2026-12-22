import { useImperativeHandle, useLayoutEffect, useEffect, useRef, type ComponentProps, type ReactNode, type Ref, type RefObject } from "react"
import { IconClose, IconError, IconRefresh } from "../../icons/generated/icons.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/index.js"
import { Button } from "../button/index.js"
import { pullRefreshMessages } from "./messages.js"
import { usePullRefresh, type PullRefreshOptions, type PullRefreshState } from "./use-pull-refresh.js"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface PullRefreshIndicatorProps {
  /** What `usePullRefresh` returned. */
  pull: PullRefreshState
}

/**
 * Draws a pull's progress, the refresh and a failure with Try again, over the top of the scroll
 * container so nothing in it moves. Render it beside the container, in the same positioned
 * box. Under reduced motion a progress line takes the place of the travelling circle.
 */
export function PullRefreshIndicator({ pull }: PullRefreshIndicatorProps) {
  const { status, refresh, dismiss, scrollRef, indicatorRef } = pull
  const messages = useMessages(pullRefreshMessages)

  // Under whatever already covers the container's top: a table header beside it, or a
  // PhoneNavBar inside it, which reserves scroll padding.
  useIsoLayoutEffect(() => {
    const indicator = indicatorRef.current
    const scroller = scrollRef.current
    if (!indicator || !scroller) return
    const place = () => {
      const box = indicator.offsetParent?.getBoundingClientRect()
      if (!box) return
      const covered = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0
      indicator.style.setProperty("--_top", `${Math.round(scroller.getBoundingClientRect().top - box.top + covered)}px`)
    }
    if (status !== "idle") place()
    scroller.addEventListener("touchstart", place, { passive: true })
    return () => scroller.removeEventListener("touchstart", place)
  }, [status, indicatorRef, scrollRef])

  // The failure's buttons go when they are used: keep the keyboard where the content is.
  const leave = (action: () => void) => () => {
    const scroller = scrollRef.current
    if (scroller) {
      if (!scroller.hasAttribute("tabindex")) scroller.tabIndex = -1
      scroller.focus({ preventScroll: true })
    }
    action()
  }
  return (
    <div ref={indicatorRef} className="fa-pull-refresh-indicator" data-status={status} data-print="hide">
      <span className="fa-pull-refresh-line" aria-hidden />
      {status === "error" ? (
        <div className="glass-overlay fa-pull-refresh-error">
          <IconError />
          <span className="fa-pull-refresh-message">{messages.failed}</span>
          <Button size="sm" variant="ghost" onClick={leave(() => void refresh())}>{messages.tryAgain}</Button>
          <Button size="sm" variant="ghost" icon={<IconClose />} aria-label={messages.dismiss} onClick={leave(dismiss)} />
        </div>
      ) : (
        <span className="glass-overlay fa-pull-refresh-puck" aria-hidden>
          <IconRefresh />
        </span>
      )}
    </div>
  )
}

/** Starts a refresh from outside a PullRefresh, for a visible or menu Refresh command. */
export interface PullRefreshHandle {
  /** Resolves to whether it succeeded, and to `false` while another refresh runs. */
  refresh: () => Promise<boolean>
}

export interface PullRefreshProps extends Omit<ComponentProps<"div">, "onError" | "ref">, Pick<PullRefreshOptions, "onError"> {
  /** Names the scrolling region, which takes keyboard focus so it can be scrolled. */
  "aria-label": string
  /** Load the content again. Progress shows until the returned promise settles; a rejection is reported. */
  onRefresh: () => Promise<unknown> | void
  /** Turn pulling off, as while a selection is active. */
  disabled?: boolean
  /** Refresh from a button or menu item of yours: `actionsRef.current?.refresh()`. */
  actionsRef?: Ref<PullRefreshHandle>
  /** The scroll container, to scroll it or measure it. */
  scrollRef?: RefObject<HTMLDivElement | null>
  /** Classes for the content inside the scroll container: its padding and layout. */
  contentClassName?: string
  /**
   * Keep a Refresh button that appears on keyboard focus, before the content. Set `false` only
   * when the screen always shows a Refresh command of its own.
   * @defaultValue true
   */
  command?: boolean
  children?: ReactNode
}

/**
 * A scroll container that loads its content again when it is pulled down from the top, for an
 * app installed to a Home Screen, where there is no browser reload. Give it a definite height.
 * Rows stay in place while it runs, and a failure is shown with Try again. Pulling needs
 * touch, so also show a Refresh button or menu item that calls `actionsRef`.
 *
 * ```tsx
 * <PullRefresh aria-label="Orders" className="h-full" onRefresh={() => refetch()} actionsRef={list}>
 *   <Orders />
 * </PullRefresh>
 * ```
 */
export function PullRefresh({
  onRefresh,
  onError,
  disabled = false,
  actionsRef,
  scrollRef: scrollRefProp,
  contentClassName,
  command = true,
  className,
  style,
  children,
  ...rest
}: PullRefreshProps) {
  const messages = useMessages(pullRefreshMessages)
  const own = useRef<HTMLDivElement>(null)
  const scrollRef = scrollRefProp ?? own
  const pull = usePullRefresh({ scrollRef, onRefresh: disabled ? undefined : onRefresh, onError })
  const { refresh, status } = pull
  useImperativeHandle(actionsRef, () => ({ refresh }), [refresh])
  return (
    <div className={cx("fa-pull-refresh", className)} style={style}>
      {command ? (
        <Button
          size="sm"
          className="fa-pull-refresh-command"
          icon={<IconRefresh />}
          disabled={disabled || status === "refreshing"}
          focusableWhenDisabled={!disabled}
          onClick={() => void refresh()}
        >
          {messages.refresh}
        </Button>
      ) : null}
      <div
        role="region"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region is keyboard scrollable (R20.6)
        tabIndex={0}
        {...rest}
        ref={scrollRef}
        className="fa-pull-refresh-scroll"
        data-scroll-container=""
        aria-busy={status === "refreshing" || undefined}
      >
        <div className={cx("fa-pull-refresh-content", contentClassName)}>{children}</div>
      </div>
      <PullRefreshIndicator pull={pull} />
    </div>
  )
}
