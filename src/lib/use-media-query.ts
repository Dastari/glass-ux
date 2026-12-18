import { useCallback, useSyncExternalStore } from "react"

/**
 * Whether a media query matches. The server (and the first client render) assumes
 * `serverValue`, then the client corrects itself after hydration.
 *
 * Use for viewport overlays and device capabilities. Inside a surface, use
 * container queries for layout (R7.1, R21.1).
 * @example
 * const reduced = useMediaQuery("(prefers-reduced-motion: reduce)")
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (typeof matchMedia !== "function") return () => {}
      const list = mediaList(query)
      list.addEventListener("change", notify)
      return () => list.removeEventListener("change", notify)
    },
    [query]
  )
  return useSyncExternalStore(
    subscribe,
    () => typeof matchMedia === "function" ? mediaList(query).matches : serverValue,
    () => serverValue,
  )
}

/**
 * Internal: one MediaQueryList per query for the page, so reading a query on every render
 * (or every pointer frame) does not parse and evaluate it again. Rebuilt if matchMedia is
 * replaced (tests).
 */
const lists = new Map<string, MediaQueryList>()
let source: typeof matchMedia | undefined
export function mediaList(query: string): MediaQueryList {
  if (source !== matchMedia) {
    lists.clear()
    source = matchMedia
  }
  let list = lists.get(query)
  if (!list) lists.set(query, (list = matchMedia(query)))
  return list
}

/** The phone breakpoint from tailwind-theme.css (--breakpoint-md, 48rem): below it the shell and AppFrame show the TabBar and sidebars become sheets. */
export const PHONE_QUERY = "(width < 48rem)"

/** The desktop breakpoint (64rem): from it AppShell docks its section drawer. The same as `SHELL_QUERIES.desktop`. */
export const DESKTOP_QUERY = "(width >= 64rem)"

/** Whether the viewport is phone-sized (narrower than 48rem); `false` on the server and the first client render. For viewport-positioned overlays only. */
export function usePhoneLayout() {
  return useMediaQuery(PHONE_QUERY)
}

/** Phone-sized touch screens, including landscape, with a coarse primary pointer and no hover. */
export const HANDSET_QUERY = "(pointer: coarse) and (hover: none) and ((width < 48rem) or ((height < 30rem) and (width < 60rem)))"
