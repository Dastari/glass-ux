import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from "react";
import { cloneElement, useId, useMemo } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { cx } from "../../lib/cx.js";
import { useMessages } from "../../lib/i18n/index.js";
import { formatPercent, numberFormat } from "../../lib/locale/intl.js";
import { useLocale } from "../../lib/locale/use-locale.js";
import { Skeleton } from "../skeleton/index.js";
import { Tooltip } from "../tooltip/index.js";
import { milestoneTrackMessages } from "./messages.js";

export type MilestoneTrackTone =
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type MilestoneTrackFill = "gradient" | "solid";

/** A threshold along a MilestoneTrack. */
export interface MilestoneSegment {
  /** Stable identifier for the milestone. */
  id: string;
  /** Numeric threshold along 0..max (for example `6`, `30`, `100`). */
  value: number;
  /** Short milestone name shown beneath the track ("Playable", "Complete"). */
  label: ReactNode;
  /** Optional formatted threshold value; defaults to percentage when max is 100. */
  valueLabel?: ReactNode;
  /** Override whether the milestone is reached; defaults to `track.value >= milestone.value`. */
  reached?: boolean;
  /** Optional dot tone override for this milestone. */
  tone?: MilestoneTrackTone;
}

/** An entity pin anchored above the track with a leader stem to its exact position. */
export interface MilestoneMarker {
  /** Stable identifier for the marker. */
  id: string;
  /** Exact position along 0..max. */
  value: number;
  /** Entity name used for the callout, tooltip and accessible name. */
  label: string;
  /** Optional formatted score/value; defaults to percentage when max is 100. */
  valueLabel?: ReactNode;
  /** Avatar, badge or icon drawn inside the circular marker pin. */
  icon?: ReactNode;
  /** Marks the leader or active marker with a callout pill and accent ring. */
  highlighted?: boolean;
  /** Optional extra context shown in the marker's hover/focus tooltip. */
  detail?: ReactNode;
  /** Optional click handler to inspect or focus this marker's entity. */
  onSelect?: () => void;
  /** Optional link destination when the marker navigates to an entity page. */
  href?: string;
  /** Router-owned link element, cloned with the marker's classes and ARIA attributes. */
  render?: ReactElement<Record<string, unknown>>;
}

/** A caption spanning a sub-range beneath the track (e.g. a phase or rubric summary). */
export interface MilestoneRange {
  /** Stable identifier for the range. */
  id: string;
  /** Start value on 0..max. */
  from: number;
  /** End value on 0..max. */
  to: number;
  /** Caption centered under the span ("Frame rate · Graphical fidelity · Memory use"). */
  label: ReactNode;
}

export interface MilestoneTrackProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Current primary progress value along 0..max. */
  value: number;
  /** Upper bound of the track. Default: `100`. */
  max?: number;
  /** Ordered milestones along the track. */
  milestones: readonly MilestoneSegment[];
  /** Optional entity pins tethered above the track with collision-avoiding stems. */
  markers?: readonly MilestoneMarker[];
  /** Optional range captions spanning between thresholds beneath the track. */
  ranges?: readonly MilestoneRange[];
  /** Visual tone of the bar and reached dots. Default: `"accent"`. */
  tone?: MilestoneTrackTone;
  /** Bar fill treatment: `"gradient"` (accent→accent-2) or `"solid"`. Default: `"gradient"`. */
  fill?: MilestoneTrackFill;
  /** Accessible name for the progress track. */
  "aria-label"?: string;
  /** Element id labelling the progress track. */
  "aria-labelledby"?: string;
  /** Optional BCP 47 locale for default number/percent formatting. */
  locale?: string;
}

const ONE_DECIMAL: Intl.NumberFormatOptions = { maximumFractionDigits: 1 };

function clampPct(value: number, max: number): number {
  if (max <= 0 || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

function defaultFormatValue(value: number, max: number, locale: string): string {
  if (max === 100) {
    return Number.isInteger(value)
      ? formatPercent(locale, value)
      : `${numberFormat(locale, ONE_DECIMAL).format(value)}%`;
  }
  return numberFormat(locale, ONE_DECIMAL).format(value);
}

export interface PositionedMilestone {
  item: MilestoneSegment;
  pct: number;
  row: 0 | 1;
  align: "start" | "center" | "end";
  reached: boolean;
}

/**
 * Deterministic 2-row stagger so closely clustered milestones (e.g. 6%, 12%, 18%, 24%, 30%)
 * alternate vertically instead of colliding horizontally.
 */
export function layoutMilestones(
  milestones: readonly MilestoneSegment[],
  currentValue: number,
  max: number,
  staggerThresholdPct = 14,
): PositionedMilestone[] {
  const sorted = milestones
    .map((item) => ({
      item,
      pct: clampPct(item.value, max),
      reached: item.reached ?? currentValue >= item.value,
    }))
    .toSorted((a, b) => a.pct - b.pct);

  let lastRow0 = -Infinity;
  let lastRow1 = -Infinity;

  return sorted.map(({ item, pct, reached }) => {
    let row: 0 | 1 = 0;
    if (pct - lastRow0 < staggerThresholdPct) {
      row = pct - lastRow1 >= staggerThresholdPct ? 1 : lastRow0 <= lastRow1 ? 0 : 1;
    }
    if (row === 0) lastRow0 = pct;
    else lastRow1 = pct;

    const align: "start" | "center" | "end" =
      pct <= 4 ? "start" : pct >= 94 ? "end" : "start";

    return { item, pct, row, align, reached };
  });
}

export interface PositionedMarker {
  item: MilestoneMarker;
  anchorPct: number;
  pinPct: number;
}

/**
 * Spreads nearby entity markers horizontally while keeping every stem anchored to its exact
 * data value on the track. Runs a short relaxation pass so pins never overlap.
 */
export function layoutMarkers(
  markers: readonly MilestoneMarker[],
  max: number,
  minGapPct = 6.5,
): PositionedMarker[] {
  if (markers.length === 0) return [];
  const sorted = markers
    .map((item) => {
      const pct = clampPct(item.value, max);
      return { item, anchorPct: pct, pinPct: pct };
    })
    .toSorted((a, b) => a.anchorPct - b.anchorPct);

  const minBound = 3;
  const maxBound = 97;
  const effectiveGap =
    sorted.length > 1
      ? Math.min(minGapPct, (maxBound - minBound) / (sorted.length - 1))
      : minGapPct;

  for (let pass = 0; pass < 8; pass += 1) {
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1]!;
      const curr = sorted[i]!;
      const diff = curr.pinPct - prev.pinPct;
      if (diff < effectiveGap) {
        const push = (effectiveGap - diff) / 2;
        prev.pinPct = Math.max(minBound, prev.pinPct - push);
        curr.pinPct = Math.min(maxBound, curr.pinPct + push);
      }
    }
    // Enforce exact bounds after relaxation
    for (let i = 0; i < sorted.length; i += 1) {
      const entry = sorted[i]!;
      entry.pinPct = Math.min(maxBound, Math.max(minBound, entry.pinPct));
    }
  }
  // Forward + backward sweep to guarantee non-overlap even near the edges
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    if (curr.pinPct - prev.pinPct < effectiveGap) {
      curr.pinPct = Math.min(maxBound, prev.pinPct + effectiveGap);
    }
  }
  for (let i = sorted.length - 2; i >= 0; i -= 1) {
    const next = sorted[i + 1]!;
    const curr = sorted[i]!;
    if (next.pinPct - curr.pinPct < effectiveGap) {
      curr.pinPct = Math.max(minBound, next.pinPct - effectiveGap);
    }
  }

  return sorted;
}

function markerInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

/**
 * A continuous progress track annotated with proportional milestone segments, staggered threshold
 * labels, optional phase ranges, and tethered entity markers with collision-avoiding stems.
 */
export function MilestoneTrack({
  value,
  max = 100,
  milestones,
  markers = [],
  ranges = [],
  tone = "accent",
  fill = "gradient",
  locale: localeProp,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...rest
}: MilestoneTrackProps) {
  const inheritedLocale = useLocale();
  const locale = localeProp ?? inheritedLocale;
  const messages = useMessages(milestoneTrackMessages, { locale });
  const trackId = useId();

  const progressPct = clampPct(value, max);
  const valueText = defaultFormatValue(value, max, locale);

  const positionedMilestones = useMemo(
    () => layoutMilestones(milestones, value, max),
    [milestones, value, max],
  );

  const positionedMarkers = useMemo(
    () => layoutMarkers(markers, max),
    [markers, max],
  );

  const hasSecondRow = positionedMilestones.some((m) => m.row === 1);
  const hasMarkers = positionedMarkers.length > 0;

  return (
    <div
      {...rest}
      className={cx("fa-milestone-track", className)}
      data-tone={tone}
      data-fill={fill}
      data-has-markers={hasMarkers ? "" : undefined}
      data-staggered={hasSecondRow ? "" : undefined}
    >
      {hasMarkers ? (
        <div className="fa-milestone-markers" role="list" aria-label={ariaLabel ?? messages.progressLabel}>
          <svg
            className="fa-milestone-stems"
            viewBox="0 0 1000 34"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {positionedMarkers.map(({ item, anchorPct, pinPct }) => {
              const x1 = pinPct * 10;
              const x2 = anchorPct * 10;
              const midY = 17;
              const d = `M ${x1} 0 C ${x1} ${midY}, ${x2} ${midY}, ${x2} 32`;
              return (
                <g
                  key={item.id}
                  data-highlighted={item.highlighted ? "" : undefined}
                >
                  <path
                    className="fa-milestone-stem"
                    d={d}
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    className="fa-milestone-anchor-dot"
                    cx={x2}
                    cy={32}
                    r={2.5}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>

          <div className="fa-milestone-pins">
            {positionedMarkers.map(({ item, pinPct }) => {
              const formattedValue =
                item.valueLabel ?? defaultFormatValue(item.value, max, locale);
              const accessibleValue =
                typeof formattedValue === "string"
                  ? formattedValue
                  : defaultFormatValue(item.value, max, locale);
              const accessibleLabel = messages.markerAnnouncement({
                label: item.label,
                value: accessibleValue,
              });
              const pinStyle = {
                "--_pin-pct": `${pinPct}%`,
              } as CSSProperties;
              const pinContent = (
                <span className="fa-milestone-pin-circle">
                  {item.icon ? (
                    item.icon
                  ) : (
                    <span className="fa-milestone-pin-initials" aria-hidden="true">
                      {markerInitials(item.label)}
                    </span>
                  )}
                </span>
              );
              const tooltipContent = (
                <span className="fa-milestone-tooltip">
                  <strong>{item.label}</strong>
                  <span aria-hidden="true"> · </span>
                  <span data-numeric="">{formattedValue}</span>
                  {item.detail ? (
                    <span className="fa-milestone-tooltip-detail">{item.detail}</span>
                  ) : null}
                </span>
              );

              let trigger: ReactElement;
              if (item.render) {
                trigger = cloneElement(
                  item.render,
                  mergeProps(item.render.props, {
                    className: "fa-milestone-pin-trigger fa-pressable",
                    "aria-label": accessibleLabel,
                    "data-highlighted": item.highlighted ? "" : undefined,
                  }),
                  pinContent,
                );
              } else if (item.href) {
                trigger = (
                  <a
                    href={item.href}
                    className="fa-milestone-pin-trigger fa-pressable"
                    aria-label={accessibleLabel}
                    data-highlighted={item.highlighted ? "" : undefined}
                  >
                    {pinContent}
                  </a>
                );
              } else if (item.onSelect) {
                trigger = (
                  <button
                    type="button"
                    className="fa-milestone-pin-trigger fa-pressable"
                    aria-label={accessibleLabel}
                    data-highlighted={item.highlighted ? "" : undefined}
                    onClick={item.onSelect}
                  >
                    {pinContent}
                  </button>
                );
              } else {
                trigger = (
                  <span
                    tabIndex={0}
                    role="img"
                    className="fa-milestone-pin-trigger"
                    aria-label={accessibleLabel}
                    data-highlighted={item.highlighted ? "" : undefined}
                  >
                    {pinContent}
                  </span>
                );
              }

              return (
                <div
                  key={item.id}
                  role="listitem"
                  className="fa-milestone-pin"
                  data-highlighted={item.highlighted ? "" : undefined}
                  style={pinStyle}
                >
                  {item.highlighted ? (
                    <span className="fa-milestone-callout" aria-hidden="true">
                      <span className="fa-milestone-callout-name">{item.label}</span>
                      <span className="fa-milestone-callout-sep">·</span>
                      <span className="fa-milestone-callout-val" data-numeric="">
                        {formattedValue}
                      </span>
                    </span>
                  ) : null}
                  <Tooltip content={tooltipContent}>{trigger}</Tooltip>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div
        id={trackId}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(max, Math.max(0, value))}
        aria-valuetext={valueText}
        aria-label={ariaLabelledby ? undefined : (ariaLabel ?? messages.progressLabel)}
        aria-labelledby={ariaLabelledby}
        className="fa-milestone-bar"
      >
        <div
          className="fa-milestone-fill"
          style={{ inlineSize: `${progressPct}%` }}
        />
        {positionedMilestones.map(({ item, pct }) =>
          pct > 0 && pct < 100 ? (
            <span
              key={item.id}
              className="fa-milestone-tick"
              aria-hidden="true"
              style={{ "--_tick-pct": `${pct}%` } as CSSProperties}
            />
          ) : null,
        )}
      </div>

      {positionedMilestones.length > 0 || ranges.length > 0 ? (
        <div className="fa-milestone-scale">
          {ranges.map((range) => {
            const fromPct = clampPct(range.from, max);
            const toPct = clampPct(range.to, max);
            const widthPct = Math.max(0, toPct - fromPct);
            return (
              <div
                key={range.id}
                className="fa-milestone-range"
                style={
                  {
                    "--_range-start": `${fromPct}%`,
                    "--_range-size": `${widthPct}%`,
                  } as CSSProperties
                }
              >
                {range.label}
              </div>
            );
          })}

          <ol className="fa-milestone-labels">
            {positionedMilestones.map(({ item, pct, row, align, reached }) => {
              const formattedThreshold =
                item.valueLabel ?? defaultFormatValue(item.value, max, locale);
              return (
                <li
                  key={item.id}
                  className="fa-milestone-item"
                  data-row={row}
                  data-align={align}
                  data-reached={reached ? "" : undefined}
                  data-tone={item.tone}
                  style={{ "--_ms-pct": `${pct}%` } as CSSProperties}
                >
                  <span className="fa-milestone-item-value" data-numeric="">
                    {formattedThreshold}
                  </span>
                  <span className="fa-milestone-item-label">
                    <span className="fa-milestone-item-dot" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

export interface MilestoneTrackSkeletonProps {
  /** Reserve space for marker pins above the track. Default: `false`. */
  markers?: boolean;
  /** Number of milestone label placeholders below the track. Default: `4`. */
  milestones?: number;
  className?: string;
}

/** Matching placeholder box for `MilestoneTrack`. */
export function MilestoneTrackSkeleton({
  markers = false,
  milestones = 4,
  className,
}: MilestoneTrackSkeletonProps) {
  return (
    <div
      className={cx("fa-milestone-track", className)}
      data-skeleton=""
      aria-hidden="true"
    >
      {markers ? (
        <div className="fa-milestone-skel-markers">
          <Skeleton.Block className="fa-milestone-skel-pin" radius="full" />
          <Skeleton.Block className="fa-milestone-skel-pin" radius="full" />
        </div>
      ) : null}
      <Skeleton.Block className="fa-milestone-skel-bar" radius="full" />
      <div className="fa-milestone-skel-labels">
        {Array.from({ length: milestones }, (_, i) => (
          <div key={i} className="fa-milestone-skel-label">
            <Skeleton.Text type="caption" width="45%" />
            <Skeleton.Text type="caption" width="80%" />
          </div>
        ))}
      </div>
    </div>
  );
}
