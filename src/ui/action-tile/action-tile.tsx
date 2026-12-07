import { mergeProps } from "@base-ui/react/merge-props";
import {
  cloneElement,
  type ComponentProps,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from "react";
import { IconArrowRight } from "../../icons/generated/icons.js";
import { cx } from "../../lib/cx.js";
import { useTabStop } from "../../lib/tab-stop.js";
import { Skeleton } from "../skeleton/index.js";

export type ActionTileTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface ActionTileProps
  extends Omit<ComponentProps<"div">, "children" | "onClick"> {
  /** Short category or heading line ("Xbox Series X|S", "Pro plan"). */
  label: ReactNode;
  /** Prominent headline figure or action title ("€60.99", "Test a build"). */
  value: ReactNode;
  /** Optional muted secondary line below the value. */
  detail?: ReactNode;
  /** Optional inline badge or pill beside the trailing arrow ("-24%", "Recommended"). */
  badge?: ReactNode;
  /** Surface emphasis. `neutral` uses the control fill; `accent` uses the palette gradient. Default: `"neutral"`. */
  tone?: ActionTileTone;
  /** Optional leading icon. Pass without a size. */
  icon?: ReactNode;
  /** Trailing cue inside the circular well. Defaults to a directional arrow; pass `null` to omit. */
  trailingIcon?: ReactNode | null;
  /** Tabular figures for prices, counts and percentages. */
  numeric?: boolean;
  /** Link destination. Renders an anchor when provided. */
  href?: string;
  /** Link target (used when `href` is set). */
  target?: string;
  /** Link rel (used when `href` is set). */
  rel?: string;
  /** Click handler when rendered as a button or alongside `href`. */
  onClick?: MouseEventHandler<HTMLElement>;
  /** Disables interaction. */
  disabled?: boolean;
  /** Router-owned link element, cloned with the tile's classes and interaction props. */
  render?: ReactElement<Record<string, unknown>>;
}

/**
 * A compact pressable action or offer tile: label, prominent value, optional inline badge,
 * and a circular trailing arrow cue. Adapts across palettes, light/dark modes and RTL.
 */
export function ActionTile({
  label,
  value,
  detail,
  badge,
  tone = "neutral",
  icon,
  trailingIcon,
  numeric = false,
  href,
  target,
  rel,
  onClick,
  disabled = false,
  render,
  className,
  tabIndex: tabIndexProp,
  ...rest
}: ActionTileProps) {
  const tabIndex = useTabStop(disabled ? -1 : tabIndexProp);
  const trailing =
    trailingIcon === null ? null : (trailingIcon ?? <IconArrowRight />);

  const sharedProps = {
    ...rest,
    tabIndex,
    className: cx(
      "fa-action-tile fa-pressable fa-lit",
      tone === "neutral" && "glass-control",
      className,
    ),
    "data-tone": tone,
    "data-disabled": disabled ? "" : undefined,
  };

  const content = (
    <>
      {icon ? (
        <span className="fa-action-tile-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="fa-action-tile-text">
        <span className="fa-action-tile-label">{label}</span>
        <span
          className="fa-action-tile-value"
          data-numeric={numeric ? "" : undefined}
        >
          {value}
        </span>
        {detail ? <span className="fa-action-tile-detail">{detail}</span> : null}
      </span>
      {badge || trailing ? (
        <span className="fa-action-tile-end">
          {badge ? <span className="fa-action-tile-badge">{badge}</span> : null}
          {trailing ? (
            <span className="fa-action-tile-cue" aria-hidden="true">
              {trailing}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );

  if (render) {
    return cloneElement(
      render,
      mergeProps(render.props, {
        ...sharedProps,
        ...(onClick ? { onClick } : {}),
        ...(disabled ? { "aria-disabled": true } : {}),
      }),
      content,
    );
  }

  if (href) {
    return (
      <a
        {...(sharedProps as ComponentProps<"a">)}
        href={disabled ? undefined : href}
        target={target}
        rel={rel}
        aria-disabled={disabled || undefined}
        onClick={
          disabled
            ? (event) => {
                event.preventDefault();
              }
            : (onClick as MouseEventHandler<HTMLAnchorElement> | undefined)
        }
      >
        {content}
      </a>
    );
  }

  return (
    <button
      {...(sharedProps as ComponentProps<"button">)}
      type="button"
      disabled={disabled}
      onClick={onClick as MouseEventHandler<HTMLButtonElement> | undefined}
    >
      {content}
    </button>
  );
}

export interface ActionTileSkeletonProps {
  /** Reserve space for the inline badge pill. Default: `true`. */
  badge?: boolean;
  /** Reserve space for the optional detail line below the value. Default: `false`. */
  detail?: boolean;
  className?: string;
}

/** Matching placeholder box for `ActionTile`. */
export function ActionTileSkeleton({
  badge = true,
  detail = false,
  className,
}: ActionTileSkeletonProps) {
  return (
    <div
      className={cx("glass-control fa-action-tile", className)}
      data-tone="neutral"
      data-skeleton=""
      aria-hidden="true"
    >
      <span className="fa-action-tile-text">
        <Skeleton.Text type="caption" width="55%" />
        <Skeleton.Text type="headline" width="42%" />
        {detail ? <Skeleton.Text type="caption" width="65%" /> : null}
      </span>
      <span className="fa-action-tile-end">
        {badge ? <Skeleton.Block className="fa-action-tile-skel-badge" radius="full" /> : null}
        <Skeleton.Block className="fa-action-tile-skel-cue" radius="full" />
      </span>
    </div>
  );
}
