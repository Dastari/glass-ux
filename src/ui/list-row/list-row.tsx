import { mergeProps } from "@base-ui/react/merge-props";
import { Button as BaseButton } from "@base-ui/react/button";
import {
  cloneElement,
  isValidElement,
  lazy,
  Suspense,
  useContext,
  useRef,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { IconChevronRight } from "../../icons/generated/icons.js";
import type { ActionSet } from "../../lib/actions/actions.js";
import { cx } from "../../lib/cx.js";
import { hasSwipeActions, type SwipeActions } from "../actions/swipe-types.js";
import { TruncatedText } from "../truncated-text/index.js";
import { ListGroupContext } from "./context.js";

const RowActions = /* @__PURE__ */ lazy(() => import("./row-actions.js")) as unknown as typeof import("./row-actions.js").default;

/** A row's own actions, drawn as a ⋯ menu at its end. */
export interface ListRowActions<T> {
  /** The entity's actions, from `defineActions`. */
  set: ActionSet<T>;
  /** The entity this row shows. */
  target: T;
  /** The entity's name, for the menu's accessible name: "Actions for Order 1042". */
  label: string;
}

export interface ListRowProps<T = unknown> extends Omit<
  ComponentProps<typeof BaseButton>,
  "title"
> {
  /** Main row label; rich nodes receive a truncation tooltip. */ title: ReactNode;
  /** Secondary information, below the title. */ meta?: ReactNode;
  /** Leading icon or identity glyph. */ icon?: ReactNode;
  /** Non-interactive trailing metadata or count. */ trailing?: ReactNode;
  /** Marks the currently selected destination. */ selected?: boolean;
  /**
   * Show a chevron at the row's end, for a row that leads to another screen. It points in the
   * reading direction and is decorative: give the row a link (`render`) or `onClick`.
   */
  disclosure?: boolean;
  /** Wrap the title and meta onto more lines instead of truncating them. */
  wrap?: boolean;
  /**
   * Whether the row is a control. Default: true, except inside a `ListGroup`, where a row with
   * no `render`, event handler, `disabled` or submit type is static text with no tab stop.
   */
  interactive?: boolean;
  /** The row's actions, as a ⋯ menu beside the row's own control. */
  actions?: ListRowActions<T>;
  /**
   * Actions a touch swipe reveals, by id from `actions`, which it needs: the ⋯ menu always
   * holds them too. One row is open at a time; a tap elsewhere, scrolling or Escape closes it.
   */
  swipeActions?: SwipeActions;
}

const EVENT_HANDLER = /^on[A-Z]/;

/** Something to press: a link or element of the host's, a handler, or a form's button. */
function acts(rest: Record<string, unknown>) {
  if (rest.render || rest.disabled || rest.type === "submit" || rest.type === "reset") return true;
  return Object.keys(rest).some((key) => EVENT_HANDLER.test(key) && typeof rest[key] === "function");
}

/** A host's anchor or router link, which keeps link semantics rather than becoming a button. */
function linkOf(render: unknown): ReactElement<Record<string, unknown>> | null {
  if (!isValidElement<Record<string, unknown>>(render)) return null;
  return render.type === "a" || "href" in render.props || "to" in render.props ? render : null;
}

/**
 * A list row sharing the library's item recipe and native keyboard activation: a button, a link
 * through `render`, or static text in a `ListGroup`. With `actions` it gains a ⋯ menu, and with
 * `swipeActions` a touch shortcut to some of them.
 */
export function ListRow<T = unknown>({
  title,
  meta,
  icon,
  trailing,
  selected = false,
  disclosure = false,
  wrap = false,
  interactive,
  actions,
  swipeActions,
  className,
  ...rest
}: ListRowProps<T>) {
  const grouped = useContext(ListGroupContext);
  const frame = useRef<HTMLDivElement>(null);
  const Text = wrap ? "span" : TruncatedText;
  const content = (
    <>
      {icon ? <span className="fa-list-row-icon">{icon}</span> : null}
      <span className="fa-list-row-text">
        <Text>{title}</Text>
        {meta ? <Text className="fa-list-row-meta">{meta}</Text> : null}
      </span>
      {trailing ? (
        <span className="fa-list-row-trailing">{trailing}</span>
      ) : null}
      {disclosure ? (
        <IconChevronRight className="fa-list-row-disclosure" />
      ) : null}
    </>
  );
  const shared = {
    "data-selected": selected ? "" : undefined,
    "data-disabled": rest.disabled ? "" : undefined,
    "data-wrap": wrap ? "" : undefined,
  };

  let row: ReactElement;
  const link =
    rest.nativeButton === undefined && !rest.disabled ? linkOf(rest.render) : null;
  if (!(interactive ?? (!grouped || acts(rest)))) {
    const {
      type: _type,
      render: _render,
      nativeButton: _nativeButton,
      focusableWhenDisabled: _focusable,
      disabled: _disabled,
      style,
      ...props
    } = rest;
    row = (
      <div
        {...(props as ComponentProps<"div">)}
        style={typeof style === "function" ? undefined : style}
        {...shared}
        className={cx("fa-list-row fa-list-row-static", typeof className === "string" ? className : undefined)}
      >
        {content}
      </div>
    );
  } else if (link) {
    const { render: _render, type: _type, disabled: _disabled, focusableWhenDisabled: _focusable, nativeButton: _native, ...props } = rest;
    row = cloneElement(
      link,
      mergeProps(link.props, {
        ...props,
        ...shared,
        className: cx("fa-item fa-list-row", typeof className === "string" ? className : undefined),
      } as Record<string, unknown>),
      content,
    );
  } else {
    row = (
      <BaseButton
        type="button"
        {...rest}
        {...shared}
        className={cx("fa-item fa-list-row", className as string | undefined)}
      >
        {content}
      </BaseButton>
    );
  }

  if (!actions) return row;
  const swipes = hasSwipeActions(swipeActions);
  return (
    <div ref={frame} className={cx("fa-list-row-frame", swipes && "fa-swipe")}>
      <div className="fa-list-row-slide">
        {row}
        <span className="fa-list-row-menu">
          {/* The row keeps the menu's space, so the button arriving moves nothing. */}
          <Suspense fallback={null}>
            <RowActions<T>
              actions={actions}
              swipe={swipes ? swipeActions : undefined}
              frame={frame}
            />
          </Suspense>
        </span>
      </div>
    </div>
  );
}
