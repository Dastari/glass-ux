import { mergeProps } from "@base-ui/react/merge-props";
import {
  cloneElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { cx } from "../../lib/cx.js";
import { useTabStop } from "../../lib/tab-stop.js";
import type { ButtonSize, ButtonVariant } from "../button/index.js";
import { buttonClass } from "../button/button-class.js";

import { Tooltip } from "../tooltip/index.js";

/** Labelled navigation link, or a named icon link with an automatic tooltip. */
export type ButtonLinkProps = ButtonLinkBase & (
  | { children: Exclude<ReactNode, null | undefined | boolean> }
  | { children?: never; icon: ReactElement; "aria-label": string }
);

interface ButtonLinkBase extends Omit<ComponentProps<"a">, "children"> {
  /** Shared Button appearance. Default: secondary. */
  variant?: ButtonVariant;
  /** Shared control height and insets. Default: md. */
  size?: ButtonSize;
  /** `circle` rounds the ends fully: a circle for an icon link, a pill with a label. Default: the control radius. */
  shape?: "default" | "circle";
  /** Leading icon, automatically sized. */
  icon?: ReactNode;
  /** Trailing icon, automatically sized. */
  iconEnd?: ReactNode;
  /** Stretch to the container width. */
  block?: boolean;
  /** Router-owned anchor. Routing props, styles, ref and event handlers are preserved. */
  render?: ReactElement<Record<string, unknown>>;
}

/** A button-styled link with native navigation and open-in-new-tab behaviour. */
export function ButtonLink({
  variant = "secondary",
  size = "md",
  shape = "default",
  icon,
  iconEnd,
  block = false,
  render,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const tabIndex = useTabStop(rest.tabIndex);
  const iconOnly = children == null;
  const props = {
    ...rest,
    tabIndex,
    className: cx(buttonClass(variant), className),
    "data-variant": variant,
    "data-size": size,
    "data-shape": shape === "circle" ? "circle" : undefined,
    "data-floating": variant === "glass" ? "" : undefined,
    "data-icon-only": iconOnly ? "" : undefined,
    "data-block": block ? "" : undefined,
  };
  const content = (
    <>
      {icon}
      {iconOnly ? null : <span className="fa-btn-label">{children}</span>}
      {iconEnd}
    </>
  );
  const link = render ? (
    cloneElement(render, mergeProps(render.props, props), content)
  ) : (
    <a {...props}>{content}</a>
  );
  return iconOnly ? <Tooltip content={rest["aria-label"]}>{link}</Tooltip> : link;
}
