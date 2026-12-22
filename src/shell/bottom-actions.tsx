/**
 * BottomActions — a phone screen's next step in thumb reach (R21.3): one primary action and at
 * most two others, in a glass bar that floats over the end of the scroll container.
 *
 * The bar is sticky and in the flow, so it keeps its own room at the end of the content without
 * padding the container, and works in any scroll container (a fixed bar would attach to the
 * nearest contained window or pane). Script adds what CSS cannot know: scroll padding on the
 * container, so a focused field stops above the bar; the on-screen keyboard's height; and the
 * gap that holds the bar at the bottom of a screen with little content.
 */
import { isValidElement, useEffect, useRef, type ComponentProps, type ReactNode } from "react"
import { cx } from "../lib/cx.js"
import { focusFirst } from "../lib/focus.js"
import { useMessages } from "../lib/i18n/index.js"
import { observeElementSizes } from "../lib/resize-observer.js"
import { reserveScrollPadding, scrollFrame } from "../lib/scroll-frame.js"
import { isTextEntryTarget } from "../lib/text-entry.js"
import { useMediaQuery } from "../lib/use-media-query.js"
import { shellMessages } from "./messages.js"
import { SHELL_QUERIES } from "./queries.js"

export interface BottomActionsProps extends Omit<ComponentProps<"div">, "children"> {
  /** The screen's one main action, normally a primary Button. */
  primary: ReactNode
  /** One or two supporting controls, before the primary action. */
  secondary?: ReactNode
  /**
   * Why the primary action is unavailable, shown above the buttons on phones and beside them on
   * wider screens. By default it is the primary Button's own `disabledReason`, which
   * assistive technology already reads with the button. Pass it here when `primary` is a
   * component of your own, or `null` to leave it out.
   */
  reason?: ReactNode
  /**
   * How it shares a phone with the AppShell's or AppFrame's `tabBar`. `above` sits over the
   * TabBar. `replace` hides the TabBar while these actions are mounted, for a step in a task
   * where changing section is not the next thing to do.
   * @defaultValue "above"
   */
  tabBar?: "above" | "replace"
  /**
   * `auto` floats the bar on phones (below 48rem) and places it inline on wider screens.
   * `phone` floats it at every width, for a phone-sized pane or preview.
   * @defaultValue "auto"
   */
  layout?: "auto" | "phone"
}

/** How many BottomActions hide each shell's TabBar. */
const replacing = new WeakMap<HTMLElement, number>()

/** Hide the enclosing shell's TabBar until released, moving focus out of it first. */
function replaceTabBar(bar: HTMLElement) {
  const shell = bar.closest<HTMLElement>(".fa-shell, .fa-frame")
  if (!shell) return
  const tabs = shell.querySelector(".fa-shell-slot-tabbar, .fa-frame-tabbar")
  if (tabs?.contains(document.activeElement)) focusFirst([], scrollFrame(bar))
  replacing.set(shell, (replacing.get(shell) ?? 0) + 1)
  shell.setAttribute("data-tabbar-replaced", "")
  return () => {
    const left = (replacing.get(shell) ?? 1) - 1
    replacing.set(shell, left)
    if (!left) shell.removeAttribute("data-tabbar-replaced")
  }
}

/** Keep the floating bar clear of the keyboard, the content's end and focused fields. */
function float(bar: HTMLElement) {
  const scroller = scrollFrame(bar)
  const content = bar.parentElement ?? scroller
  const reserve = reserveScrollPadding(scroller, "end")
  const page = scroller === document.scrollingElement
  const view = window.visualViewport
  let frame = 0
  let lift = 0
  let keyboard = 0

  const place = () => {
    frame = 0
    const bottom = page ? document.documentElement.clientHeight : Math.min(scroller.getBoundingClientRect().bottom, document.documentElement.clientHeight)
    // A pinch zoom also shrinks the visual viewport; only typing brings up a keyboard.
    const typing = view && view.scale < 1.01 && isTextEntryTarget(document.activeElement)
    const covered = typing ? Math.max(0, Math.round(bottom - view.offsetTop - view.height)) : 0
    const raised = covered > keyboard
    if (covered !== keyboard) {
      keyboard = covered
      if (covered) bar.style.setProperty("--_keyboard", `${covered}px`)
      else bar.style.removeProperty("--_keyboard")
    }
    // Short content: push the bar down to where it would float over long content. Whatever
    // follows it, such as the content's own end padding, shows up as overflow and is taken back.
    if (lift) bar.style.removeProperty("--_lift")
    const edge = Number.parseFloat(getComputedStyle(bar).bottom) || 0
    lift = 0
    if (scroller.scrollHeight <= scroller.clientHeight) {
      const gap = Math.floor(bottom - edge - bar.getBoundingClientRect().bottom)
      if (gap > 0) {
        bar.style.setProperty("--_lift", `${gap}px`)
        lift = Math.max(0, gap - Math.max(0, scroller.scrollHeight - scroller.clientHeight))
        bar.style.setProperty("--_lift", `${lift}px`)
      }
    }
    reserve.set(bar.offsetHeight + edge)
    const active = document.activeElement
    if (raised && active && scroller.contains(active) && !bar.contains(active)) active.scrollIntoView({ block: "nearest" })
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(place)
  }
  place()
  const sizes = observeElementSizes(schedule)
  for (const element of new Set([bar, scroller, content])) sizes.observe(element)
  view?.addEventListener("resize", schedule)
  view?.addEventListener("scroll", schedule)
  document.addEventListener("focusin", schedule)
  document.addEventListener("focusout", schedule)
  return () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    view?.removeEventListener("resize", schedule)
    view?.removeEventListener("scroll", schedule)
    document.removeEventListener("focusin", schedule)
    document.removeEventListener("focusout", schedule)
    reserve.release()
    bar.style.removeProperty("--_lift")
    bar.style.removeProperty("--_keyboard")
  }
}

/**
 * A phone screen's main action, floating above the end of its scroll container, and an ordinary
 * row of buttons on wider screens. Render it last in the scroll container's content. On a
 * phone it clears the safe areas, the TabBar and the on-screen keyboard, and focused fields
 * scroll clear of it.
 *
 * ```tsx
 * <BottomActions
 *   primary={<Button variant="primary" disabledReason={ready ? undefined : "Choose a driver first"}>Start delivery</Button>}
 *   secondary={<Button>Reassign</Button>}
 * />
 * ```
 */
export function BottomActions({ primary, secondary, reason: reasonProp, tabBar = "above", layout = "auto", className, ...rest }: BottomActionsProps) {
  const messages = useMessages(shellMessages)
  const phone = useMediaQuery(SHELL_QUERIES.phone)
  const floating = phone || layout === "phone"
  const ref = useRef<HTMLDivElement>(null)
  const own = isValidElement<{ disabledReason?: string }>(primary) ? primary.props.disabledReason : undefined
  const reason = reasonProp === undefined ? own : reasonProp

  useEffect(() => (floating && ref.current ? float(ref.current) : undefined), [floating])
  useEffect(() => (phone && tabBar === "replace" && ref.current ? replaceTabBar(ref.current) : undefined), [phone, tabBar])

  return (
    <div
      role="group"
      aria-label={messages.screenActions}
      {...rest}
      ref={ref}
      className={cx("glass-chrome fa-bottom-actions", className)}
      data-floating={floating ? "" : undefined}
      data-layout={layout}
    >
      {reason ? (
        // The button's own reason is already its description, so only a reason passed here is read.
        <p className="fa-bottom-actions-reason" aria-hidden={reasonProp === undefined ? true : undefined}>
          {reason}
        </p>
      ) : null}
      <div className="fa-bottom-actions-row">
        {secondary ? <div className="fa-bottom-actions-secondary">{secondary}</div> : null}
        <div className="fa-bottom-actions-primary">{primary}</div>
      </div>
    </div>
  )
}
