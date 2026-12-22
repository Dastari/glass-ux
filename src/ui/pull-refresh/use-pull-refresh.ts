import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { useAnnounce } from "../../hooks/use-announce.js"
import { useMessages } from "../../lib/i18n/index.js"
import { prefersReducedMotion } from "../../lib/motion.js"
import { remPx } from "../../lib/rem.js"
import { isTextEntryTarget } from "../../lib/text-entry.js"
import { pullRefreshMessages } from "./messages.js"

/** `idle`, `refreshing` until the promise settles, or `error` until it is dismissed or tried again. */
export type PullRefreshStatus = "idle" | "refreshing" | "error"

export interface PullRefreshOptions {
  /** The scroll container the pull starts in. */
  scrollRef: RefObject<HTMLElement | null>
  /** Load the content again. Progress shows until the returned promise settles; a rejection is reported. Leave it out to turn pulling off. */
  onRefresh?: () => Promise<unknown> | void
  /** Receives a failed refresh, for logging or a message of your own. The indicator reports it either way. */
  onError?: (error: unknown) => void
}

/** What {@link usePullRefresh} returns, for PullRefreshIndicator and a Refresh command. */
export interface PullRefreshState {
  status: PullRefreshStatus
  /** Refresh without the gesture. Resolves to whether it succeeded, and to `false` while another refresh runs. */
  refresh: () => Promise<boolean>
  /** Clear a reported failure. */
  dismiss: () => void
  /** Internal: the scroll container, for the indicator to sit at the top of. */
  scrollRef: RefObject<HTMLElement | null>
  /** Internal: the indicator, which follows the finger without rendering. */
  indicatorRef: RefObject<HTMLDivElement | null>
}

/** The indicator travels this share of the finger's distance, up to a limit, and refreshes past the threshold. */
const RESISTANCE = 0.55
const THRESHOLD_REM = 3.5
const LIMIT_REM = 5

/** Surfaces that the same downward drag closes, and areas that handle drags themselves. */
const OWN_DRAG = '.fa-dialog[data-sheet], .fa-dialog[data-edge="bottom"], [data-swipe-direction="down"], [data-base-ui-swipe-ignore]'

const scrolls = (node: Element) => {
  const { overflowY } = getComputedStyle(node)
  return (overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight
}

/**
 * Whether a touch on `target` may pull: everything that would scroll down with it is already at
 * the top, and nothing on the way claims the drag (a slider, a drag handle, a sheet).
 */
function canPull(target: EventTarget | null, scroller: HTMLElement): boolean {
  if (!(target instanceof Element) || isTextEntryTarget(target) || target.closest(OWN_DRAG)) return false
  for (let node: Element | null = target; node && node !== scroller; node = node.parentElement) {
    const { touchAction } = getComputedStyle(node)
    if (touchAction === "none" || touchAction === "pan-x") return false
    if (node.scrollTop > 0) return false
  }
  if (scroller.scrollTop > 0) return false
  if (scrolls(scroller)) return true
  // A short list scrolls nothing itself, so the drag belongs to whatever scrolls around it.
  for (let node = scroller.parentElement; node; node = node.parentElement) if (node.scrollTop > 0) return false
  return true
}

/**
 * Pull to refresh on a scroll container you already have: draw `PullRefreshIndicator` with the
 * result, in a positioned box around the container. `PullRefresh` does both with a container of
 * its own, and DataTable takes `onPullRefresh`.
 *
 * A pull starts only when the container is at the top, never inside a sheet that the same drag
 * closes, and it keeps the browser's own pull to refresh from running. The content does not
 * move. The start and the outcome are announced. Touch only, so also offer `refresh` as
 * a visible button or menu item.
 */
export function usePullRefresh({ scrollRef, onRefresh, onError }: PullRefreshOptions): PullRefreshState {
  const messages = useMessages(pullRefreshMessages)
  const announce = useAnnounce()
  const [status, setStatus] = useState<PullRefreshStatus>("idle")
  const indicatorRef = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const mounted = useRef(true)
  const latest = useRef({ onRefresh, onError, messages })
  useEffect(() => {
    latest.current = { onRefresh, onError, messages }
  })
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refresh = useCallback(async () => {
    const { onRefresh: run, messages: words } = latest.current
    if (busy.current || !run) return false
    busy.current = true
    setStatus("refreshing")
    announce(words.refreshing, { key: "pull-refresh" })
    try {
      await run()
      if (mounted.current) {
        announce(words.refreshed, { key: "pull-refresh" })
        setStatus("idle")
      }
      return true
    } catch (error) {
      if (mounted.current) {
        announce(words.failed, { key: "pull-refresh" })
        setStatus("error")
      }
      latest.current.onError?.(error)
      return false
    } finally {
      busy.current = false
    }
  }, [announce])
  const dismiss = useCallback(() => setStatus((current) => (current === "error" ? "idle" : current)), [])

  const enabled = Boolean(onRefresh)
  useEffect(() => {
    const scroller = scrollRef.current
    if (!enabled || !scroller) return
    let start: { x: number; y: number } | null = null
    let pulled: number | null = null
    let listening = false

    const rest = () => {
      start = null
      pulled = null
      const indicator = indicatorRef.current
      if (!indicator) return
      delete indicator.dataset.pulling
      delete indicator.dataset.ready
      indicator.style.removeProperty("--_pull")
      indicator.style.removeProperty("--_progress")
    }
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!start || !touch) return
      if (event.touches.length > 1) return rest()
      const x = Math.abs(touch.clientX - start.x)
      const y = touch.clientY - start.y
      if (pulled === null) {
        if (!x && !y) return
        // The first move decides: once the browser starts scrolling it cannot be stopped.
        if (y <= x || !event.cancelable || event.defaultPrevented) return rest()
        const indicator = indicatorRef.current
        if (indicator) indicator.dataset.pulling = prefersReducedMotion() ? "still" : "live"
      }
      event.preventDefault()
      const rem = remPx()
      pulled = Math.max(0, Math.min(y * RESISTANCE, LIMIT_REM * rem))
      const progress = Math.min(1, pulled / (THRESHOLD_REM * rem))
      const indicator = indicatorRef.current
      if (!indicator) return
      indicator.style.setProperty("--_pull", `${pulled}px`)
      indicator.style.setProperty("--_progress", progress.toFixed(3))
      indicator.toggleAttribute("data-ready", progress === 1)
    }
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (start) rest()
      if (!touch || event.touches.length > 1 || busy.current || !canPull(event.target, scroller)) return
      start = { x: touch.clientX, y: touch.clientY }
    }
    const onEnd = () => {
      const far = pulled !== null && pulled >= THRESHOLD_REM * remPx()
      rest()
      if (far) void refresh()
    }
    // A listener that may prevent scrolling makes every scroll wait for script, so it is there
    // only while the container is at the top. (Adding it in touchstart is too late in Safari.)
    const listen = () => {
      const top = scroller.scrollTop <= 0
      if (top === listening) return
      listening = top
      if (top) scroller.addEventListener("touchmove", onMove, { passive: false })
      else if (pulled === null) scroller.removeEventListener("touchmove", onMove)
    }
    listen()
    scroller.addEventListener("scroll", listen, { passive: true })
    scroller.addEventListener("touchstart", onStart, { passive: true })
    scroller.addEventListener("touchend", onEnd)
    scroller.addEventListener("touchcancel", rest)
    return () => {
      rest()
      scroller.removeEventListener("touchmove", onMove)
      scroller.removeEventListener("scroll", listen)
      scroller.removeEventListener("touchstart", onStart)
      scroller.removeEventListener("touchend", onEnd)
      scroller.removeEventListener("touchcancel", rest)
    }
  }, [enabled, refresh, scrollRef])

  return useMemo(() => ({ status, refresh, dismiss, scrollRef, indicatorRef }), [status, refresh, dismiss, scrollRef])
}
