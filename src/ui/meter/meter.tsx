import { Meter as BaseMeter } from "@base-ui/react/meter"
import type { CSSProperties, ReactNode } from "react"
import { cx } from "../../lib/cx.js"
import { formatPercent } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { useMessages } from "../../lib/i18n/index.js"
import { Skeleton } from "../skeleton/index.js"
import { meterMessages } from "./messages.js"

export type MeterLevel = "normal" | "warning" | "danger"

/**
 * Which way a level goes bad. `high-bad` (the default): used space, temperature, wear, where
 * the warning and danger bands are at the top. `low-bad`: battery charge, signal strength,
 * runtime remaining, where they are at the bottom.
 */
export type MeterDirection = "high-bad" | "low-bad"

/** The default thresholds, as fractions of max, for each direction. */
export const METER_THRESHOLDS: Record<MeterDirection, { warningAt: number; dangerAt: number }> = {
  "high-bad": { warningAt: 0.75, dangerAt: 0.9 },
  "low-bad": { warningAt: 0.25, dangerAt: 0.1 },
}

/**
 * Which band a fill ratio falls in. Thresholds are fractions of max (0–1). With `high-bad` a
 * ratio at or above a threshold is in its band; with `low-bad`, at or below it.
 */
export function meterLevel(ratio: number, warningAt?: number, dangerAt?: number, direction: MeterDirection = "high-bad"): MeterLevel {
  const defaults = METER_THRESHOLDS[direction]
  const warn = warningAt ?? defaults.warningAt
  const danger = dangerAt ?? defaults.dangerAt
  if (direction === "low-bad") {
    if (ratio <= danger) return "danger"
    if (ratio <= warn) return "warning"
    return "normal"
  }
  if (ratio >= danger) return "danger"
  if (ratio >= warn) return "warning"
  return "normal"
}

export interface MeterProps {
  value: number
  /** Upper value or visible-item limit, as specified by the type. */
  max?: number
  /** What is measured: "C: · Local disk", "Memory". */
  label?: ReactNode
  /** The reading, with units: "212 GB of 256 GB". Defaults to the percentage. */
  valueText?: string
  /** Fraction of max where the bar turns warning: at or above it (default 0.75), or at or
   *  below it with `direction="low-bad"` (default 0.25). */
  warningAt?: number
  /** Fraction of max where the bar turns danger: default 0.9, or 0.1 with `direction="low-bad"`. */
  dangerAt?: number
  /** Which way the level goes bad: `high-bad` (default) for disk use or temperature, `low-bad`
   *  for battery charge or signal strength, whose warning and danger bands are at the bottom.
   *  Past a threshold the spoken reading says so: "212 GB of 256 GB, high", "8%, very low". */
  direction?: MeterDirection
  /** `stacked`: label and reading above the bar. `inline`: bar then reading on one line —
   *  for table cells and dense lists. */
  layout?: "stacked" | "inline"
  /** The bar's colour below the warning threshold. `neutral` (default) keeps a healthy level
   *  calm; `data` uses the first data colour (`--chart-1`) where the level is itself the data
   *  being compared, such as disk use in a table. Warning and danger apply past their
   *  thresholds either way. `success` is green for a level where more is good, such as licence
   *  seats all assigned: it has no thresholds, so a full bar stays green, unless you set
   *  `warningAt`, `dangerAt` or `direction`. A battery is `tone="success" direction="low-bad"`:
   *  green while charged, warning and danger as it runs down. */
  tone?: "neutral" | "data" | "success"
  /**
   * Show threshold marks and turn warning/danger past them. Defaults to `true` for `neutral`
   * and `data`, and `false` for `success` unless `warningAt`, `dangerAt` or `direction` is set.
   * Pass `false` with `tone="data"` for plain counts (such as licence seats) that have no
   * warning threshold.
   */
  thresholds?: boolean
  /** Accessible name when there is no visible label. */
  "aria-label"?: string
  className?: string
}

/**
 * A level within a known range: disk, memory, licence seats. Neutral while healthy (or the
 * data colour with `tone="data"`); the bar turns warning and danger as it crosses its
 * thresholds, and the threshold is marked on the track so the reader sees how close it is.
 */
export function Meter({
  value,
  max = 100,
  label,
  valueText,
  warningAt: warningAtProp,
  dangerAt: dangerAtProp,
  direction: directionProp,
  layout = "stacked",
  tone = "neutral",
  thresholds: thresholdsProp,
  className,
  "aria-label": ariaLabel,
}: MeterProps) {
  const locale = useLocale()
  const messages = useMessages(meterMessages)
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  const direction = directionProp ?? "high-bad"
  const warningAt = warningAtProp ?? METER_THRESHOLDS[direction].warningAt
  const dangerAt = dangerAtProp ?? METER_THRESHOLDS[direction].dangerAt
  // Success has no thresholds unless the host sets one, or says which way is bad.
  const thresholds =
    thresholdsProp ?? (tone !== "success" || warningAtProp !== undefined || dangerAtProp !== undefined || directionProp !== undefined)
  const level = thresholds ? meterLevel(ratio, warningAt, dangerAt, direction) : "normal"
  const reading = valueText ?? formatPercent(locale, Math.round(ratio * 100))
  // The band is drawn in colour; it is spoken too.
  const spoken =
    level === "normal"
      ? reading
      : direction === "low-bad"
        ? (level === "danger" ? messages.readingVeryLow : messages.readingLow)({ reading })
        : (level === "danger" ? messages.readingVeryHigh : messages.readingHigh)({ reading })
  return (
    <BaseMeter.Root
      value={value}
      max={max}
      aria-label={label ? undefined : ariaLabel}
      aria-valuetext={spoken}
      className={cx("fa-meter", className)}
      data-level={level}
      data-direction={direction === "low-bad" ? direction : undefined}
      data-layout={layout}
      data-tone={tone === "neutral" ? undefined : tone}
      data-unmarked={thresholds ? undefined : ""}
      style={{ "--_warn-at": `${warningAt * 100}%` } as CSSProperties}
    >
      {layout === "stacked" ? (
        <div className="fa-meter-head">
          {label ? <BaseMeter.Label className="fa-meter-label">{label}</BaseMeter.Label> : null}
          <span className="fa-meter-value" data-numeric>
            {reading}
          </span>
        </div>
      ) : null}
      <BaseMeter.Track className="fa-meter-track">
        <BaseMeter.Indicator className="fa-meter-indicator" />
        <span className="fa-meter-mark" aria-hidden />
      </BaseMeter.Track>
      {layout === "inline" ? (
        <span className="fa-meter-value" data-numeric>
          {reading}
        </span>
      ) : null}
    </BaseMeter.Root>
  )
}

/** Same rows and heights as a loaded Meter. */
export function MeterSkeleton({ layout = "stacked", className }: {
  /** The layout of the Meter it stands in for (default `stacked`). */
  layout?: "stacked" | "inline"
  className?: string
}) {
  return (
    <div className={cx("fa-meter", className)} data-layout={layout} aria-hidden data-skeleton="">
      {layout === "stacked" ? (
        <div className="fa-meter-head">
          <Skeleton.Text type="label" width="45%" className="fa-meter-skel-text" />
        </div>
      ) : null}
      <span className="fa-meter-track" />
      {layout === "inline" ? <Skeleton.Text type="caption" className="fa-meter-skel-value" /> : null}
    </div>
  )
}
