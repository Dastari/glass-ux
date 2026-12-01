import { TruncatedText } from "../../truncated-text/index.js";
import { CopyButton } from "../../copy-button/index.js";
import type { ReactNode } from "react";

export interface TextCellProps {
  children: ReactNode;
  /** Identifiers (IP addresses, serials, versions): tabular figures (R8.4). */
  identifier?: boolean;
  /** Secondary text in the muted ink. */
  muted?: boolean;
  /**
   * A CopyButton after the text, for values people paste elsewhere: serials, MAC addresses,
   * paths. `true` copies the text; give `value` when the text is not what is copied, and
   * `label` to name it ("Copy serial number"; default "Copy"). Its space is kept at rest; it
   * shows while the row is hovered or holds focus, and Tab from the active row reaches it.
   */
  copy?: boolean | { label?: string; value?: string };
}

/** Single-line text that truncates with an ellipsis; the full text appears on hover. */
export function TextCell({ children, identifier, muted, copy }: TextCellProps) {
  const text = (
    <TruncatedText
      className="fa-dt-text"
      data-identifier={identifier ? "" : undefined}
      data-muted={muted ? "" : undefined}
    >
      {children}
    </TruncatedText>
  );
  if (!copy) return text;
  const options = copy === true ? {} : copy;
  const value =
    options.value ??
    (typeof children === "string" || typeof children === "number" ? String(children) : "");
  if (import.meta.env.DEV && !value)
    console.error("TextCell: `copy` needs a `value` when the cell's text is not a string.");
  return (
    <span className="fa-dt-copy">
      {text}
      <CopyButton
        value={value}
        label={options.label}
        size="xs"
        className="fa-dt-row-button fa-dt-copy-button"
        data-dt-interactive=""
      />
    </span>
  );
}

/** Two stacked lines: a value and a data subtitle ("Windows 11 Business" / "10.0.26300"). */
export function TwoLineCell({
  title,
  subtitle,
}: {
  title: ReactNode;
  /** Data shown beneath or beside the title. */
  subtitle?: ReactNode;
}) {
  return (
    <span className="fa-dt-two-line">
      <TruncatedText className="fa-dt-text">{title}</TruncatedText>
      {subtitle ? (
        <TruncatedText className="fa-dt-text fa-dt-two-line-sub">
          {subtitle}
        </TruncatedText>
      ) : null}
    </span>
  );
}

/** Shared muted reading for a missing table value. Hosts may supply a domain-specific alternative. */
export const EMPTY_CELL = <TextCell muted>—</TextCell>;
