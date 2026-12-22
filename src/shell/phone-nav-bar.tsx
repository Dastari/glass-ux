/**
 * PhoneNavBar — a phone screen's header (R21): a back control at the start, round actions at the
 * end, and the screen's title large in the content. Once the large title scrolls out of view a
 * compact copy and the scroll edge fade in, with opacity and transform only, so nothing moves.
 *
 * It renders two siblings, the sticky bar and the large title, so the bar sticks for the whole of
 * the scroll container's content rather than for a wrapper's height.
 *
 * PhoneNavBar.Actions finds its bar through the document: the bar in its nearest shared ancestor,
 * and of several there the one opened last that is not hidden. A screen's own actions therefore
 * stay with that screen when a record is mounted above its list.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { IconChevronLeft } from "../icons/generated/icons.js"
import { cx } from "../lib/cx.js"
import { useMessages } from "../lib/i18n/index.js"
import { observeElementSize } from "../lib/resize-observer.js"
import { reserveScrollPadding, scrollFrame } from "../lib/scroll-frame.js"
import { useMediaQuery } from "../lib/use-media-query.js"
import { ButtonLink } from "../ui/button-link/index.js"
import { Button } from "../ui/button/index.js"
import { shellMessages } from "./messages.js"
import { SHELL_QUERIES } from "./queries.js"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/* ── Which bar an Actions uses ───────────────────────────────────────────────── */

interface MountedBar {
  element: HTMLElement
  /** Where its actions render. */
  slot: HTMLElement
  /** Shown at every width, rather than on phones only. */
  always: boolean
}

/** The mounted bars, in the order they opened. */
const bars = new Set<MountedBar>()
const listeners = new Set<() => void>()
const notify = () => {
  for (const listener of listeners) listener()
}

const isShown = ({ element }: MountedBar) =>
  !element.closest("[inert], [hidden]") && (element.checkVisibility?.({ visibilityProperty: true }) ?? true)

function findBar(from: Element, phone: boolean): MountedBar | null {
  for (let node = from.parentElement; node; node = node.parentElement) {
    const within = [...bars].filter((bar) => (phone || bar.always) && node.contains(bar.element))
    if (within.length) return within.findLast(isShown) ?? within.at(-1) ?? null
  }
  return null
}

/** Register a bar, and look again when an ancestor of it is hidden or shown. */
function registerBar(bar: MountedBar) {
  bars.add(bar)
  notify()
  const visibility = new MutationObserver(() => {
    if (bars.size > 1) notify()
  })
  for (let node: Element | null = bar.element; node; node = node.parentElement)
    visibility.observe(node, { attributes: true, attributeFilter: ["inert", "hidden", "class", "style"] })
  return () => {
    visibility.disconnect()
    bars.delete(bar)
    notify()
  }
}

/* ── The bar ─────────────────────────────────────────────────────────────────── */

/** Where a PhoneNavBar's back control goes. */
export interface PhoneNavBarBack {
  /** The previous screen's title. It is the visible label, and the control is named "Back to …". */
  label: string
  /** Your router's link: `<Link to="/" />`. */
  render?: ReactElement<Record<string, unknown>>
  /** A plain link's address, instead of `render`. */
  href?: string
  /** For history or state navigation. Without `render` or `href` the control is a button. */
  onClick?: () => void
}

export interface PhoneNavBarProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** The screen's title: the large heading, and the compact copy in the bar. */
  title: string
  /** The way back, naming the previous screen. Omit it on a top-level screen. */
  back?: PhoneNavBarBack
  /**
   * The large title's element. Use `h2` for a screen inside a page that already has its `h1`.
   * @defaultValue "h1"
   */
  titleAs?: "h1" | "h2"
  /**
   * Keep the large title from 48rem up, where the bar itself is not shown. Leave it off when a
   * TopBar breadcrumb or an EntityHeader already names the screen there.
   * @defaultValue false
   */
  wideTitle?: boolean
  /**
   * `auto` shows the bar on phones (below 48rem). `phone` shows it at every width, for a
   * phone-sized pane or preview.
   * @defaultValue "auto"
   */
  layout?: "auto" | "phone"
}

function PhoneNavBarRoot({ title, back, titleAs: Title = "h1", wideTitle = false, layout = "auto", className, ...rest }: PhoneNavBarProps) {
  const messages = useMessages(shellMessages)
  const barRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLDivElement>(null)
  // `edge` while the large title is partly under the bar, `title` once it has gone.
  const [passed, setPassed] = useState<"none" | "edge" | "title">("none")

  useIsoLayoutEffect(() => {
    if (!barRef.current || !slotRef.current) return
    return registerBar({ element: barRef.current, slot: slotRef.current, always: layout === "phone" })
  }, [layout])

  // An observer whose root ends under the bar: no scroll listener, and nothing runs per frame.
  useEffect(() => {
    const bar = barRef.current
    const heading = headingRef.current
    if (!bar || !heading) return
    const scroller = scrollFrame(bar)
    const reserve = reserveScrollPadding(scroller, "start")
    let seen: IntersectionObserver | undefined
    const watch = () => {
      seen?.disconnect()
      const height = bar.offsetHeight
      reserve.set(height)
      if (!height || typeof IntersectionObserver === "undefined") return setPassed("none")
      seen = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1)
          if (!entry) return
          const under = entry.boundingClientRect.top < (entry.rootBounds?.top ?? height)
          setPassed(!under ? "none" : entry.isIntersecting ? "edge" : "title")
        },
        // One pixel above the bar's end, so a rounded height does not count as scrolled.
        { root: scroller === document.scrollingElement ? null : scroller, rootMargin: `-${height - 1}px 0px 0px 0px`, threshold: [0, 1] }
      )
      seen.observe(heading)
    }
    const stop = observeElementSize(bar, watch)
    return () => {
      stop()
      seen?.disconnect()
      reserve.release()
    }
  }, [layout])

  const backProps = back && {
    variant: "ghost" as const,
    className: "fa-phone-nav-back",
    icon: <IconChevronLeft />,
    "aria-label": messages.backTo(back.label),
    onClick: back.onClick,
    children: back.label,
  }
  return (
    <>
      <div
        {...rest}
        ref={barRef}
        className={cx("fa-phone-nav", className)}
        data-layout={layout}
        data-scrolled={passed === "none" ? undefined : ""}
        data-condensed={passed === "title" ? "" : undefined}
      >
        <div className="glass-chrome fa-phone-nav-edge" aria-hidden />
        <div className="fa-phone-nav-start">
          {back && backProps ? (
            back.render || back.href ? <ButtonLink {...backProps} {...(back.href ? { href: back.href } : null)} render={back.render} /> : <Button {...backProps} />
          ) : null}
        </div>
        <span className="fa-phone-nav-title" aria-hidden>{title}</span>
        <div ref={slotRef} className="fa-phone-nav-end" />
      </div>
      <div ref={headingRef} className="fa-phone-nav-heading" data-layout={layout} data-wide-title={wideTitle ? "" : undefined}>
        <Title className="fa-phone-nav-large">{title}</Title>
      </div>
    </>
  )
}

export interface PhoneNavBarActionsProps {
  /** One or two controls, normally round icon-only Buttons. */
  children: ReactNode
}

/**
 * Controls that belong to the screen's bar on phones and stay where they are written on wider
 * screens. Render it anywhere in the screen. Its contents mount again when they move, as when a
 * tablet turns across 48rem, so keep their state above it.
 */
function PhoneNavBarActions({ children }: PhoneNavBarActionsProps) {
  const phone = useMediaQuery(SHELL_QUERIES.phone)
  const hereRef = useRef<HTMLDivElement>(null)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useIsoLayoutEffect(() => {
    const update = () => setSlot(hereRef.current ? (findBar(hereRef.current, phone)?.slot ?? null) : null)
    update()
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [phone])
  return (
    <div ref={hereRef} className="fa-phone-nav-inline">
      {slot ? createPortal(children, slot) : children}
    </div>
  )
}

/**
 * A phone screen's navigation bar: back at the start, actions at the end, and a large title in
 * the content that gives way to a compact one as it scrolls off. Render it first inside the
 * screen's scroll container, and give padding to the content after it rather than to the
 * container, so the bar reaches its edges.
 *
 * ```tsx
 * <PhoneNavBar title="Orders" back={{ label: "Home", render: <Link to="/" /> }} />
 * <PhoneNavBar.Actions>
 *   <Button shape="circle" variant="glass" aria-label="New order" icon={<IconPlus />} />
 * </PhoneNavBar.Actions>
 * ```
 */
export const PhoneNavBar = /* @__PURE__ */ Object.assign(PhoneNavBarRoot, { Actions: PhoneNavBarActions })
