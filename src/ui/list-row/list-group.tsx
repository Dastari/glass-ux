import {
  Children,
  Fragment,
  isValidElement,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cx } from "../../lib/cx.js";
import { Surface } from "../surface/index.js";
import { ListGroupContext } from "./context.js";

export interface ListGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** Names the group, above it. Without one, pass `aria-label`. */
  header?: ReactNode;
  /** A note about the group, below it. It describes the list to assistive technology. */
  footer?: ReactNode;
  /**
   * The rows, one list item each: `ListRow`, `SettingRow` and `FactList variant="rows"`, in any
   * mix. Fragments and arrays are read through, so mapped and conditional rows work.
   */
  children?: ReactNode;
}

/** The rows themselves: fragments opened, and nothing for false or null. */
function rowsOf(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child): ReactNode[] => {
    if (!isValidElement<{ children?: ReactNode }>(child) || child.type !== Fragment) return [child];
    return rowsOf(child.props.children).map((row, index) => (
      <Fragment key={`${child.key}${isValidElement(row) ? row.key : index}`}>{row}</Fragment>
    ));
  });
}

/**
 * An inset grouped list for a record's details, settings and links onward: rows on one rounded
 * surface, hairlines that start at each row's text, and presses that run edge to edge. It is a
 * list named by its header. Place it on the canvas, not inside a Panel.
 */
export function ListGroup({
  header,
  footer,
  children,
  className,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...rest
}: ListGroupProps) {
  const id = useId();
  const headerId = header ? `${id}-header` : undefined;
  const footerId = footer ? `${id}-footer` : undefined;
  return (
    <div {...rest} className={cx("fa-list-group", className)}>
      {header ? (
        <div id={headerId} className="fa-list-group-header">
          {header}
        </div>
      ) : null}
      <Surface
        as="ul"
        // Safari drops the list role from a list without markers.
        role="list"
        material="card"
        className="fa-list-group-items"
        aria-label={label}
        aria-labelledby={labelledBy ?? (label ? undefined : headerId)}
        aria-describedby={cx(describedBy, footerId) || undefined}
      >
        <ListGroupContext value={true}>
          {rowsOf(children).map((row, index) => (
            <li
              key={isValidElement(row) ? row.key : index}
              className="fa-list-group-item"
            >
              {row}
            </li>
          ))}
        </ListGroupContext>
      </Surface>
      {footer ? (
        <div id={footerId} className="fa-list-group-footer">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
