import {
  createContext,
  useContext,
  useImperativeHandle,
  useRef,
  type ComponentProps,
  type ElementType,
  type ReactNode,
  type RefObject,
} from "react";
import { cx } from "../../lib/cx.js";
import { useScrollEdges } from "../../lib/use-scroll-edges.js";
import type { GlassLevel } from "../../lib/appearance/appearance.js";

export type SurfaceMaterial =
  "chrome" | "panel" | "card" | "overlay" | "float" | "control" | "inset";
export type SurfaceRadius =
  "control" | "tile" | "surface" | "overlay" | "dialog" | "none";
export type SurfacePadding = "none" | "overlay" | "tile" | "compact" | "panel" | "dialog";

type SurfaceProps<T extends ElementType> = {
  /** Semantic element rendered by the polymorphic component. */
  as?: T;
  /** Shared glass material. Use card for repeated tiles: the panel rim and fill without backdrop blur. */
  material?: SurfaceMaterial;
  /** Semantic corner-radius role. */
  radius?: SurfaceRadius;
  /**
   * Semantic padding role. `overlay` is the item-list inset; pair it with `radius="overlay"` so `.fa-item` rows nest.
   * `compact` is the panel inset tightened for dense tool panes (`--inset-panel-compact`): 12px at the default scale
   * under comfortable density and 8px under compact density, so it stays smaller than `panel` (20px, 16px) in both.
   */
  padding?: SurfacePadding;
  /** Make this surface a size container so its contents can respond with @container. */
  container?: boolean;
  /**
   * This surface's own material level, for itself and what it contains: `full` (Glass),
   * `reduced` (Frosted) or `solid`. Never more transparent than the page's level, which a
   * person may have chosen: on a Frosted page a `full` surface stays Frosted. Default: the page's.
   */
  glass?: GlassLevel;
  /**
   * This surface floats over scrolling content (a search bar, an action bar). For the `chrome` and
   * `overlay` materials: in Flat it follows the `floatingChrome` appearance, so it can be
   * translucent beside a TabBar, and chrome turns opaque under reduced transparency and increased
   * contrast. Positioning is the caller's. Default false.
   */
  floating?: boolean;
  /**
   * Make the surface a pressable list-card / link-card with hover, active press and focus-visible
   * states (for `<Surface as="a" ... interactive>` or `<Surface as="button" ... interactive>`).
   */
  interactive?: boolean;
  /** Highlight an interactive surface as the selected or active card. */
  selected?: boolean;
} & Omit<ComponentProps<T>, "as">;

/**
 * A piece of glass. Picks a material from glass.css and a radius role; layout is the
 * caller's. Prefer Panel for content panes — it adds the header/body/footer slots.
 */
export function Surface<T extends ElementType = "div">({
  as,
  material = "panel",
  radius = "surface",
  padding = "none",
  container = false,
  glass,
  floating = false,
  interactive = false,
  selected = false,
  className,
  ...rest
}: SurfaceProps<T>) {
  const Component: ElementType = as ?? "div";
  return (
    <Component
      {...rest}
      className={cx(`glass-${material}`, "fa-surface", interactive && "fa-pressable", className)}
      data-radius={radius}
      data-padding={padding}
      data-container={container ? "" : undefined}
      data-glass={glass}
      {...(floating ? { "data-floating": "" } : null)}
      data-interactive={interactive ? "" : undefined}
      data-selected={selected ? "" : undefined}
    />
  );
}

export interface PanelProps extends ComponentProps<"section"> {
  /** Let the body scroll inside a bounded panel instead of growing the page. */
  scroll?: boolean;
  /**
   * Tighten the inset of the header, body and footer to `--inset-panel-compact`, for dense tool
   * panes. It follows density and UI scale like `--inset-panel`: 12px at the default scale under
   * comfortable density and 8px under compact density, against 20px and 16px for a regular panel.
   * A Panel nested inside keeps its own inset. Default false.
   */
  compact?: boolean;
  /** This panel's own material level; see Surface `glass`. Default: the page's. */
  glass?: GlassLevel;
}

/**
 * The standard content pane: glass-panel, surface radius, header/body/footer slots.
 * Every Panel is an inline-size container named `panel`, so anything inside it lays out
 * against the panel's width — never the viewport's.
 */
export function Panel({ scroll = false, compact = false, glass, className, ...rest }: PanelProps) {
  return (
    <PanelScroll value={scroll}>
      <section
        {...rest}
        className={cx("glass-panel fa-surface fa-panel", className)}
        data-radius="surface"
        data-scroll={scroll ? "" : undefined}
        data-compact={compact ? "" : undefined}
        data-glass={glass}
      />
    </PanelScroll>
  );
}

/** Whether the enclosing Panel scrolls its body. */
const PanelScroll = /* @__PURE__ */ createContext(false);
const NO_ELEMENT: RefObject<HTMLElement | null> = { current: null };

export interface PanelHeaderProps extends Omit<
  ComponentProps<"header">,
  "title"
> {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Right-aligned controls. Keep to ghost/secondary buttons, tabs or a segmented control. */
  actions?: ReactNode;
  /** Heading level for the title; panels on a page are normally h2. */
  level?: 2 | 3 | 4;
  /**
   * `tight` drops the header's control-height minimum and starts the body a small step below
   * it, for small summary panels in a dense dashboard (a heading over a short list). The top
   * keeps the panel's inset, so the title still lines up with the sides. Default `default`.
   */
  density?: "default" | "tight";
}

/** A Panel heading with an optional icon, description and trailing actions. */
export function PanelHeader({
  icon,
  title,
  description,
  actions,
  level = 2,
  density = "default",
  className,
  children,
  ...rest
}: PanelHeaderProps) {
  const Heading = `h${level}` as const;
  return (
    <header {...rest} className={cx("fa-panel-header", className)} data-density={density === "tight" ? "tight" : undefined}>
      {icon ? <span className="fa-panel-header-icon">{icon}</span> : null}
      <div className="fa-panel-header-text">
        <Heading className="fa-panel-title">{title}</Heading>
        {description ? (
          <p className="fa-panel-description">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="fa-panel-actions">{actions}</div> : null}
      {children}
    </header>
  );
}

/** The content slot of a Panel, with consistent padding and support for a bounded scrolling parent. */
export function PanelBody({ className, ref, ...rest }: ComponentProps<"div">) {
  const own = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => own.current!, []);
  // A scrolling body publishes its edges: it contains the wheel only while it overflows.
  const edges = useScrollEdges(useContext(PanelScroll) ? own : NO_ELEMENT);
  // While it overflows it is a scroll region, so it takes focus for the keyboard (R20.6).
  const overflows = edges.top || edges.bottom || edges.left || edges.right;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll region must be keyboard scrollable (R20.6)
    <div
      tabIndex={overflows ? 0 : undefined}
      {...rest}
      ref={own}
      className={cx("fa-panel-body", className)}
      data-scrolled-top={edges.top ? "" : undefined}
      data-scrolled-bottom={edges.bottom ? "" : undefined}
      data-scrolled-left={edges.left ? "" : undefined}
      data-scrolled-right={edges.right ? "" : undefined}
    />
  );
}

/** The supporting content and actions slot at the bottom of a Panel. */
export function PanelFooter({ className, ...rest }: ComponentProps<"footer">) {
  return <footer {...rest} className={cx("fa-panel-footer", className)} />;
}
