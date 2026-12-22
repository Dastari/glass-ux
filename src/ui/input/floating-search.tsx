import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react"
import { cx } from "../../lib/cx.js"
import { SearchField, type SearchFieldProps } from "./input.js"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Less than this hidden at the bottom is a browser's own toolbar, not a keyboard. */
const KEYBOARD_MIN_PX = 100
/** The gap kept above the keyboard. */
const KEYBOARD_GAP_PX = 8

/**
 * Raise the open field above the on-screen keyboard. iOS, and Android unless the page asks
 * otherwise, lay the keyboard over the page: only the visual viewport shrinks, so anything at
 * the bottom of the layout viewport is behind it.
 */
function useKeyboardLift(ref: RefObject<HTMLElement | null>, active: boolean) {
  useIsoLayoutEffect(() => {
    const element = ref.current
    const viewport = typeof window === "undefined" ? null : window.visualViewport
    if (!active || !element || !viewport) return
    const place = () => {
      const hidden = document.documentElement.clientHeight - viewport.height
      // Pinch zoom shrinks the visual viewport too: the page is being read, not typed into.
      const keyboard = hidden > KEYBOARD_MIN_PX && viewport.scale < 1.01
      const lift = keyboard ? element.getBoundingClientRect().bottom + KEYBOARD_GAP_PX - (viewport.offsetTop + viewport.height) : 0
      element.style.setProperty("--_lift", `${Math.max(0, Math.round(lift))}px`)
    }
    place()
    viewport.addEventListener("resize", place)
    viewport.addEventListener("scroll", place)
    return () => {
      viewport.removeEventListener("resize", place)
      viewport.removeEventListener("scroll", place)
      element.style.removeProperty("--_lift")
    }
  }, [ref, active])
}

export interface FloatingSearchProps extends Omit<SearchFieldProps, "size" | "width" | "shortcut" | "unit" | "trailing" | "revealed" | "onRevealedChange"> {
  /** Called when the field opens (focus, or a query arriving) and when it rests as a button again. */
  onExpandedChange?: (expanded: boolean) => void
}

/**
 * A search that rests as one round button and opens into a field: beside the phone tab bar in
 * `TabBar.Dock`, or in any positioned box, whose width it opens across from its bottom edge.
 *
 * The round button is the input itself, so one tap focuses it and brings up the keyboard. Open,
 * it stays above the on-screen keyboard. It stays open while it holds a query, with its Clear
 * button, and rests when it is left empty. Escape clears a query, then closes the empty field.
 * Value, naming and events are SearchField's; the text is at least 16px, so iOS does not zoom.
 *
 * ```tsx
 * <TabBar.Dock>
 *   <TabBar.Root aria-label="Main">…</TabBar.Root>
 *   <FloatingSearch aria-label="Search orders" value={query} onValueChange={setQuery} />
 * </TabBar.Dock>
 * ```
 */
export function FloatingSearch({ className, value, defaultValue, onValueChange, onKeyDown, onFocus, onBlur, onClick, onExpandedChange, ...rest }: FloatingSearchProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [innerFilled, setInnerFilled] = useState(() => String(defaultValue ?? "") !== "")
  const filled = value !== undefined ? String(value) !== "" : innerFilled
  const [focused, setFocused] = useState(false)
  // Escape rests the empty field and leaves focus on it, so a keyboard keeps its place.
  const [rested, setRested] = useState(false)
  const expanded = filled || (focused && !rested)
  useKeyboardLift(rootRef, expanded)

  const reported = useRef(expanded)
  useEffect(() => {
    if (reported.current === expanded) return
    reported.current = expanded
    onExpandedChange?.(expanded)
  }, [expanded, onExpandedChange])

  return (
    <div
      ref={rootRef}
      className={cx("fa-floating-search", className)}
      data-expanded={expanded ? "" : undefined}
      onFocus={() => {
        setFocused(true)
        if (!focused) setRested(false)
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        // Pressing Clear moves focus inside the field.
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
        setFocused(false)
      }}
    >
      <div className="glass-chrome fa-floating-search-box" data-floating="">
        <SearchField
          enterKeyHint="search"
          {...rest}
          size="lg"
          className="fa-floating-search-field"
          value={value}
          defaultValue={defaultValue}
          onValueChange={(next, details) => {
            setInnerFilled(next !== "")
            onValueChange?.(next, details)
          }}
          onFocus={onFocus}
          onBlur={onBlur}
          onClick={(event) => {
            onClick?.(event)
            setRested(false)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.defaultPrevented) return
            if (event.key === "Escape") restOnEscape(event, expanded, () => setRested(true))
            else if (event.key !== "Tab" && event.key !== "Shift") setRested(false)
          }}
        />
      </div>
    </div>
  )
}

/** Escape on the open, empty field closes it and nothing around it; a filled field clears first. */
function restOnEscape(event: KeyboardEvent<HTMLInputElement>, expanded: boolean, rest: () => void) {
  if (!expanded || event.currentTarget.value !== "") return
  event.preventDefault()
  event.stopPropagation()
  rest()
}
