import { useLayoutEffect, type ReactNode, type RefObject } from "react"

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect

/** The vertical band an element can be seen in: its scrolling ancestors and the visual viewport. */
function visibleBand(element: Element) {
  const viewport = window.visualViewport
  let top = viewport?.offsetTop ?? 0
  let bottom = top + (viewport?.height ?? window.innerHeight)
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (!/auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowY)) continue
    const box = parent.getBoundingClientRect()
    top = Math.max(top, box.top)
    bottom = Math.min(bottom, box.bottom)
  }
  return { top, bottom }
}

/**
 * Keep the focused control in view when an error wraps and grows its message line: an error in
 * this field or in one above pushes what follows down. Only a control that the growth itself
 * pushed out is brought back, so a reader who scrolled away is left where they are.
 */
export function useKeepFocusInView(slot: RefObject<HTMLElement | null>, error: ReactNode) {
  // An element is new on every render; its arrival is what counts.
  const shown = typeof error === "string" ? error : Boolean(error)
  useIsomorphicLayoutEffect(() => {
    const element = slot.current
    const focused = document.activeElement
    if (!shown || !element || !(focused instanceof HTMLElement) || focused === document.body) return
    const line = Number.parseFloat(getComputedStyle(element.parentElement ?? element).minHeight) || 0
    const growth = element.getBoundingClientRect().height - line
    if (growth < 1) return
    const field = element.closest(".fa-field")
    const follows = Boolean(element.compareDocumentPosition(focused) & Node.DOCUMENT_POSITION_FOLLOWING)
    if (!follows && !field?.contains(focused)) return
    const box = focused.getBoundingClientRect()
    const { top, bottom } = visibleBand(focused)
    if (follows) {
      const wasInView = box.bottom - growth <= bottom && box.top - growth >= top
      if (wasInView && box.bottom > bottom) focused.scrollIntoView({ block: "nearest" })
      return
    }
    // The focused control's own message: bring the message in, unless that would lose the control.
    const message = element.getBoundingClientRect()
    if (box.top < top || box.bottom > bottom || message.bottom <= bottom) return
    if (message.bottom - box.top <= bottom - top) element.scrollIntoView({ block: "nearest" })
  }, [slot, shown])
}
