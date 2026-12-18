import { useLayoutEffect, useState, type RefObject } from "react"
import { observeElementSize } from "./resize-observer.js"
import { HANDSET_QUERY, useMediaQuery } from "./use-media-query.js"

export function useScreenPresentation(
  presentation: "auto" | "framed" | "fullscreen" = "auto",
  inline?: RefObject<HTMLElement | null>,
  context: "layout" | "login" | "messenger" = "layout",
) {
  const phone = useMediaQuery(HANDSET_QUERY)
  const [ownsScreen, setOwnsScreen] = useState(false)
  useLayoutEffect(() => {
    const node = inline?.current
    if (!node || !phone || presentation !== "auto") return
    // A login column caps its own width. Measure its host so the cap cannot
    // prevent it expanding, or make the decision oscillate after rotation.
    const parent = node.parentElement
    if (!parent || parent.closest(".fa-dialog, .fa-window, .fa-panel-body")) return
    const login = context === "login"
    if (login && parent.closest(".fa-surface")) return
    const wrapped = context === "messenger" && parent.matches(".fa-surface") && node.matches(":only-child")
    const box = login || wrapped ? parent : node
    const measure = () => {
      const viewport = box.ownerDocument.documentElement
      // Full-width cards in a feed are still embedded. Login alone sizes to its content.
      setOwnsScreen(box.offsetWidth >= viewport.clientWidth - 1 && (login || box.offsetHeight >= viewport.clientHeight - 1))
    }
    measure()
    window.addEventListener("resize", measure)
    const off = observeElementSize(box, measure)
    return () => {
      off()
      window.removeEventListener("resize", measure)
    }
  }, [inline, context, phone, presentation])
  return presentation === "fullscreen" || (presentation === "auto" && phone && (!inline || ownsScreen))
}
