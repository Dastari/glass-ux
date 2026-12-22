/**
 * The pointer side of swipeable rows (SwipeActions): one delegated listener per list, whatever
 * its length. It decides when a touch is a swipe, moves the row by style alone (R18.5) and
 * settles it open or closed. A swipe only ever reveals buttons; it never runs one, however far
 * it goes. Rows need `touch-action: pan-y`, so the browser keeps vertical scrolling.
 */
import { isRtl } from "./direction.js"
import { tokenDuration } from "./motion.js"

export type SwipeSide = "start" | "end"

export interface RowSwipeOptions {
  /** The row under a touch, or null where a swipe must not start. */
  rowOf: (target: Element) => HTMLElement | null
  /** Whether the row has actions on that side. */
  offers: (row: HTMLElement, side: SwipeSide) => boolean
  /** Mount the row's actions, synchronously, and return their element. */
  show: (row: HTMLElement, side: SwipeSide) => HTMLElement | null
  /** Unmount them, once the row is back in place. */
  hide: () => void
}

export interface RowSwipeController {
  /** Slide the open row back. */
  close: () => void
  /** Forget an open row that has left the document. */
  prune: () => void
  destroy: () => void
}

/** Touches starting this close to the window's edge belong to the browser's back and forward swipes (px). */
const EDGE = 24
/** Travel before a touch is read as a swipe or a scroll (px). */
const SLOP = 10
/** How much more sideways than vertical a swipe is. */
const RATIO = 1.5
/** A flick opens or closes whatever the distance (px per ms). */
const FLICK = 0.35
/** How long a click that ends a gesture is swallowed for (ms). */
const CLICK_WINDOW = 350
/** Controls that use a sideways drag themselves. */
const OWN_DRAG = 'input, textarea, [contenteditable="true"], [role="slider"], .fa-slider, [data-swipe-ignore]'

interface Open {
  row: HTMLElement
  tray: HTMLElement
  side: SwipeSide
  width: number
  /** Physical direction the row moves to show the tray: 1 right, -1 left. */
  sign: 1 | -1
}

/** One row is open at a time, across every list on the page. */
let closeCurrent: (() => void) | null = null

export function createRowSwipe(root: HTMLElement, options: RowSwipeOptions): RowSwipeController {
  let open: Open | null = null
  let settling: ReturnType<typeof setTimeout> | undefined
  let endGesture: (() => void) | null = null

  const place = (offset: number) => {
    if (open) open.row.style.translate = offset ? `${offset * open.sign}px 0` : ""
  }

  /** Put the row back at once and drop everything the swipe added. */
  const reset = () => {
    clearTimeout(settling)
    const was = open
    if (!was) return
    open = null
    if (closeCurrent === close) closeCurrent = null
    was.row.style.translate = ""
    delete was.row.dataset.swipeRow
    was.row.parentElement?.removeAttribute("data-swipe-clip")
    removeDismiss()
    // The buttons are about to go: focus stays with the row (R20.3).
    if (was.tray.contains(document.activeElement)) focusRow(was.row)
    options.hide()
  }

  const settle = (toOpen: boolean) => {
    if (!open) return
    clearTimeout(settling)
    open.row.dataset.swipeRow = toOpen ? "open" : "closing"
    place(toOpen ? open.width : 0)
    if (!toOpen) settling = setTimeout(reset, tokenDuration("--duration-base", 0) + 20)
  }

  function close() {
    settle(false)
  }

  /* ── What closes an open row ──────────────────────────────────────────────── */
  const onOutside = (event: PointerEvent) => {
    if (open && !(event.target instanceof Node && open.row.contains(event.target))) close()
  }
  const onScroll = (event: Event) => {
    if (open && event.target instanceof Node && event.target.contains(open.row)) close()
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !open || open.row.dataset.swipeRow === "closing") return
    // The row is the topmost thing open: a dialog around it stays.
    event.preventDefault()
    event.stopImmediatePropagation()
    close()
  }
  const addDismiss = () => {
    document.addEventListener("pointerdown", onOutside, true)
    document.addEventListener("scroll", onScroll, { capture: true, passive: true })
    window.addEventListener("keydown", onKey, true)
    window.addEventListener("resize", close)
  }
  const removeDismiss = () => {
    document.removeEventListener("pointerdown", onOutside, true)
    document.removeEventListener("scroll", onScroll, true)
    window.removeEventListener("keydown", onKey, true)
    window.removeEventListener("resize", close)
  }

  const start = (row: HTMLElement, side: SwipeSide, sign: 1 | -1) => {
    if (closeCurrent && closeCurrent !== close) closeCurrent()
    reset()
    const tray = options.show(row, side)
    if (!tray) return false
    open = { row, tray, side, sign, width: tray.offsetWidth }
    closeCurrent = close
    // The buttons wait beside the row, outside its box: nothing may scroll to them.
    row.parentElement?.setAttribute("data-swipe-clip", "")
    addDismiss()
    return true
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return
    if (open?.tray.contains(event.target)) return
    const row = options.rowOf(event.target)
    if (!row) return
    // A row caught on its way back starts afresh.
    if (open?.row === row && row.dataset.swipeRow === "closing") reset()
    const resumes = open?.row === row
    if (!resumes) {
      if (event.clientX < EDGE || event.clientX > window.innerWidth - EDGE) return
      if (event.target.closest(OWN_DRAG)) return
    }
    endGesture?.()

    const { pointerId, clientX: fromX, clientY: fromY } = event
    let base = resumes && open ? open.width : 0
    let dragging = false
    let last = { x: fromX, at: event.timeStamp }
    let speed = 0

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return
      const dx = move.clientX - fromX
      const dy = move.clientY - fromY
      if (!dragging) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) * RATIO >= Math.abs(dx)) return stop()
        if (Math.abs(dx) <= SLOP || Math.abs(dx) <= Math.abs(dy) * RATIO) return
        if (open?.row !== row) {
          const endSign = isRtl(row) ? 1 : -1
          const sign = dx > 0 ? 1 : -1
          const side = sign === endSign ? "end" : "start"
          base = 0
          if (!row.isConnected || !options.offers(row, side) || !start(row, side, sign)) return stop()
        }
        clearTimeout(settling)
        open!.row.dataset.swipeRow = "dragging"
        dragging = true
      }
      if (!open) return stop()
      const elapsed = move.timeStamp - last.at
      if (elapsed > 0) speed = ((move.clientX - last.x) / elapsed) * open.sign
      last = { x: move.clientX, at: move.timeStamp }
      place(Math.min(open.width, Math.max(0, base + dx * open.sign)))
    }
    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return
      const tapped = !dragging && resumes
      const travelled = open ? base + (up.clientX - fromX) * open.sign : 0
      // A finger that rested before lifting has no speed left.
      if (up.timeStamp - last.at > 100) speed = 0
      const wasDragging = dragging
      stop()
      if (!wasDragging && !tapped) return
      swallowClick()
      settle(wasDragging && open !== null && (speed > FLICK || (speed > -FLICK && travelled > open.width / 2)))
    }
    const onCancel = (cancel: PointerEvent) => {
      if (cancel.pointerId !== pointerId) return
      const wasDragging = dragging
      stop()
      if (wasDragging) settle(base > 0)
    }
    function stop() {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
      if (endGesture === stop) endGesture = null
    }
    endGesture = stop
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
  }

  root.addEventListener("pointerdown", onPointerDown, { passive: true })
  return {
    close,
    prune: () => {
      if (open && !open.row.isConnected) reset()
    },
    destroy: () => {
      root.removeEventListener("pointerdown", onPointerDown)
      endGesture?.()
      reset()
    },
  }
}

/** The click a drag or a dismissing tap would end in must not open the row. */
function swallowClick() {
  const stop = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
    done()
  }
  const done = () => {
    clearTimeout(timer)
    window.removeEventListener("click", stop, true)
    window.removeEventListener("pointerdown", done, true)
  }
  const timer = setTimeout(done, CLICK_WINDOW)
  window.addEventListener("click", stop, true)
  // A new touch is a new intent.
  window.addEventListener("pointerdown", done, true)
}

function focusRow(row: HTMLElement) {
  const target = row.matches("[tabindex]") ? row : row.querySelector<HTMLElement>("button, a[href], [tabindex]")
  target?.focus({ preventScroll: true })
}
