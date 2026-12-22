/**
 * The scroll container around an element, and room kept in it for chrome that floats over its
 * edges (PhoneNavBar, BottomActions), so a focused field or a linked heading never scrolls to
 * rest under that chrome.
 */

/** The nearest ancestor that scrolls vertically, whether or not it overflows now; the document's scroller when none does. */
export function scrollFrame(element: Element): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === "auto" || overflowY === "scroll") return node
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement
}

type Edge = "start" | "end"

interface Kept {
  /** The inline value to put back once nothing floats there. */
  inline: string
  /** The scroller's own scroll padding in px, kept under the chrome's. */
  own: number
  claims: Map<object, number>
}

const kept: Record<Edge, WeakMap<HTMLElement, Kept>> = { start: new WeakMap(), end: new WeakMap() }

/**
 * Reserve scroll padding at one edge of a scroller. Several claims on an edge share it (the
 * tallest wins), and the scroller's own value returns after the last one is released.
 */
export function reserveScrollPadding(scroller: HTMLElement, edge: Edge): { set: (px: number) => void; release: () => void } {
  const property = `scroll-padding-block-${edge}`
  const claim = {}
  const release = () => {
    const entry = kept[edge].get(scroller)
    if (!entry?.claims.delete(claim)) return
    if (entry.claims.size) return write(entry)
    kept[edge].delete(scroller)
    if (entry.inline) scroller.style.setProperty(property, entry.inline)
    else scroller.style.removeProperty(property)
  }
  const write = (entry: Kept) => scroller.style.setProperty(property, `${Math.ceil(entry.own + Math.max(...entry.claims.values()))}px`)
  return {
    set(px) {
      if (px <= 0) return release()
      let entry = kept[edge].get(scroller)
      if (!entry) {
        const own = Number.parseFloat(getComputedStyle(scroller).getPropertyValue(property)) || 0
        entry = { inline: scroller.style.getPropertyValue(property), own, claims: new Map() }
        kept[edge].set(scroller, entry)
      }
      if (entry.claims.get(claim) === px) return
      entry.claims.set(claim, px)
      write(entry)
    },
    release,
  }
}
