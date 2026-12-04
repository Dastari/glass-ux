// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "../tooltip/index.js"
import { createDataTableColumns } from "./columns.js"
import { DataTable } from "./data-table.js"
import {
  DEFAULT_HEADER_ROTATE_ANGLE,
  computeRotatedHeaderMetrics,
  maxRotatedLabelRem,
  normaliseHeaderAngle,
  resolveHeaderAngle,
  rotatedSkewDeg,
  rotatedSkewTan,
  type DataTableHeaderRotateContext,
} from "./header-rotate.js"
import { resolveColumnMeta } from "./columns.js"

interface SkillRow {
  id: string
  name: string
  team: string
  firstAid: boolean
  forklift: boolean
  heights: boolean
}

const col = createDataTableColumns<SkillRow>()

const makeContext = (
  overrides: Partial<DataTableHeaderRotateContext> & {
    headerRotate?: boolean | number
  } = {},
): DataTableHeaderRotateContext => {
  const { headerRotate, ...rest } = overrides
  const meta = resolveColumnMeta({
    header: rest.label ?? "First aid",
    width: rest.width ?? 3,
    pin: rest.pinned ?? false,
    ...(headerRotate !== undefined ? { headerRotate } : {}),
  })
  return {
    id: "firstAid",
    label: "First aid",
    index: 2,
    meta,
    pinned: false,
    width: 3,
    ...rest,
  }
}

describe("header rotation resolution and geometry (#60)", () => {
  it("normalises and clamps rotation angles to [-90, 90]", () => {
    expect(normaliseHeaderAngle(undefined)).toBeNull()
    expect(normaliseHeaderAngle(false)).toBeNull()
    expect(normaliseHeaderAngle(0)).toBeNull()
    expect(normaliseHeaderAngle(Number.NaN)).toBeNull()
    expect(normaliseHeaderAngle(true)).toBe(DEFAULT_HEADER_ROTATE_ANGLE)
    expect(normaliseHeaderAngle(true, -60)).toBe(-60)
    expect(normaliseHeaderAngle(-120)).toBe(-90)
    expect(normaliseHeaderAngle(135)).toBe(90)
    expect(normaliseHeaderAngle(-45)).toBe(-45)
    expect(normaliseHeaderAngle(45)).toBe(45)
  })

  it("lets per-column headerRotate override any table-level rule", () => {
    const rule = { angle: -55, maxWidth: 4 }
    expect(resolveHeaderAngle(makeContext({ headerRotate: false }), rule)).toBeNull()
    expect(resolveHeaderAngle(makeContext({ headerRotate: 0 }), rule)).toBeNull()
    expect(resolveHeaderAngle(makeContext({ headerRotate: -90 }), rule)).toBe(-90)
    // Per-column `true` adopts the table rule's angle when present.
    expect(resolveHeaderAngle(makeContext({ width: 12, headerRotate: true }), rule)).toBe(-55)
    // Per-column explicit angle works even on a pinned column.
    expect(resolveHeaderAngle(makeContext({ pinned: true, headerRotate: -60 }), rule)).toBe(-60)
  })

  it("applies declarative rules (maxWidth, excludePinned, when) and function predicates", () => {
    const rule = { angle: -50, maxWidth: 4 }
    expect(resolveHeaderAngle(makeContext({ width: 3 }), rule)).toBe(-50)
    expect(resolveHeaderAngle(makeContext({ width: 12 }), rule)).toBeNull()
    expect(resolveHeaderAngle(makeContext({ width: 3, pinned: true }), rule)).toBeNull()
    expect(
      resolveHeaderAngle(makeContext({ width: 3, pinned: true }), {
        ...rule,
        excludePinned: false,
      }),
    ).toBe(-50)
    expect(
      resolveHeaderAngle(makeContext({ id: "skill_1", width: 3 }), {
        angle: -60,
        when: (c) => c.id.startsWith("skill_"),
      }),
    ).toBe(-60)
    expect(
      resolveHeaderAngle(makeContext({ id: "team", width: 3 }), {
        angle: -60,
        when: (c) => c.id.startsWith("skill_"),
      }),
    ).toBeNull()
    expect(
      resolveHeaderAngle(makeContext({ id: "heights" }), (c) =>
        c.id === "heights" ? -70 : false,
      ),
    ).toBe(-70)
  })

  it("computes height, maxHeight capping, and start/end overhang accurately", () => {
    const metrics = computeRotatedHeaderMetrics(
      [
        {
          angleDeg: -45,
          labelWidthPx: 140,
          lineHeightPx: 18,
          columnWidthPx: 48,
          offsetStartPx: 200,
          offsetEndPx: 0,
        },
      ],
      { baseHeightPx: 40, maxHeightPx: 160, padTopPx: 8, padBottomPx: 8 },
    )
    // 16 + 140*sin(45) + 18*cos(45) ≈ 127.7 -> ceil = 128
    expect(metrics.heightPx).toBe(128)
    expect(metrics.overhangStartPx).toBe(0)
    // reach ≈ 140*0.707 + 9*0.707 ≈ 105.4; past right edge = 105.4 - 24 + 6 ≈ 88
    expect(metrics.overhangEndPx).toBeGreaterThan(80)

    // Vertical -90° has no horizontal overhang past a 48px column.
    const vertical = computeRotatedHeaderMetrics(
      [
        {
          angleDeg: -90,
          labelWidthPx: 110,
          lineHeightPx: 18,
          columnWidthPx: 48,
          offsetStartPx: 0,
          offsetEndPx: 0,
        },
      ],
      { baseHeightPx: 40, maxHeightPx: 160, padTopPx: 8, padBottomPx: 8 },
    )
    expect(vertical.heightPx).toBe(126)
    expect(vertical.overhangEndPx).toBe(0)
    expect(vertical.overhangStartPx).toBe(0)

    // Positive +45° on the first column reserves start overhang when not preceded by a wide column.
    const positive = computeRotatedHeaderMetrics(
      [
        {
          angleDeg: 45,
          labelWidthPx: 120,
          lineHeightPx: 18,
          columnWidthPx: 48,
          offsetStartPx: 0,
          offsetEndPx: 200,
        },
      ],
      { baseHeightPx: 40, maxHeightPx: 160, padTopPx: 8, padBottomPx: 8 },
    )
    expect(positive.overhangStartPx).toBeGreaterThan(60)
    expect(positive.overhangEndPx).toBe(0)

    // Capped at maxHeightPx when a label is very long.
    const capped = computeRotatedHeaderMetrics(
      [
        {
          angleDeg: -45,
          labelWidthPx: 600,
          lineHeightPx: 18,
          columnWidthPx: 48,
          offsetStartPx: 200,
          offsetEndPx: 0,
        },
      ],
      { baseHeightPx: 40, maxHeightPx: 152, padTopPx: 8, padBottomPx: 8 },
    )
    expect(capped.heightPx).toBe(152)
    expect(maxRotatedLabelRem(-45, 9.5)).toBeGreaterThan(10)
  })
})

describe("DataTable rotated headers rendering (#60)", () => {
  beforeAll(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }))
  })
  afterEach(cleanup)
  afterAll(() => vi.unstubAllGlobals())

  const rows: SkillRow[] = [
    { id: "1", name: "Avery Chen", team: "Operations", firstAid: true, forklift: false, heights: true },
  ]

  it("applies table-level rule and per-column overrides to columnheader elements", () => {
    const columns = col.columns([
      col.accessor("name", { header: "Person", pin: true, width: 14, sortable: true }),
      col.accessor("team", { header: "Team", priority: 1, width: 10 }),
      col.accessor("firstAid", { header: "First aid", priority: 1, width: 3, align: "center" }),
      col.accessor("forklift", { header: "Forklift license", priority: 1, width: 3, align: "center", headerRotate: false }),
      col.accessor("heights", { header: "Working at heights", priority: 1, width: 3, align: "center", headerRotate: 45 }),
    ])

    const { container } = render(
      <TooltipProvider>
        <DataTable
          id="test-rotated"
          label="Skills"
          rows={rows}
          columns={columns}
          getRowId={(r) => r.id}
          headerRotate={{ angle: -50, maxWidth: 4 }}
        />
      </TooltipProvider>,
    )

    const root = container.querySelector(".fa-dt")!
    expect(root).toHaveAttribute("data-rotated-headers", "")

    const person = screen.getByRole("columnheader", { name: "Person" })
    const team = screen.getByRole("columnheader", { name: "Team" })
    const firstAid = screen.getByRole("columnheader", { name: "First aid" })
    const forklift = screen.getByRole("columnheader", { name: "Forklift license" })
    const heights = screen.getByRole("columnheader", { name: "Working at heights" })

    expect(person).not.toHaveAttribute("data-rotated")
    expect(team).not.toHaveAttribute("data-rotated")
    expect(firstAid).toHaveAttribute("data-rotated", "start")
    expect(firstAid.style.getPropertyValue("--_th-angle")).toBe("-50deg")
    expect(firstAid.style.getPropertyValue("--_th-skew")).toBe("-40deg")
    expect(firstAid.querySelector(".fa-dt-th-tools")).not.toBeNull()
    expect(forklift).not.toHaveAttribute("data-rotated")
    expect(heights).toHaveAttribute("data-rotated", "end")
    expect(heights.style.getPropertyValue("--_th-angle")).toBe("45deg")
    expect(heights.style.getPropertyValue("--_th-skew")).toBe("45deg")
  })

  it("computes parallelogram skew angles and respects per-column resizable and reorderable flags", () => {
    expect(rotatedSkewDeg(-45)).toBe(-45)
    expect(rotatedSkewDeg(-60)).toBe(-30)
    expect(rotatedSkewDeg(-90)).toBe(0)
    expect(rotatedSkewDeg(45)).toBe(45)
    expect(rotatedSkewTan(-45)).toBe(-1)
    expect(rotatedSkewTan(-90)).toBe(0)

    const columns = col.columns([
      col.accessor("name", { header: "Person", pin: true, width: 14 }),
      col.accessor("firstAid", {
        header: "First aid",
        priority: 1,
        width: 3,
        resizable: false,
        reorderable: false,
      }),
    ])

    render(
      <TooltipProvider>
        <DataTable
          id="test-rotated-locked"
          label="Skills"
          rows={rows}
          columns={columns}
          getRowId={(r) => r.id}
          headerRotate={{ angle: -45, maxWidth: 4 }}
        />
      </TooltipProvider>,
    )

    const firstAid = screen.getByRole("columnheader", { name: "First aid" })
    expect(firstAid.querySelector(".fa-dt-column-grip")).toBeNull()
    expect(firstAid.querySelector(".fa-dt-resize")).toBeNull()
    expect(firstAid.querySelector(".fa-dt-th-tools .fa-dt-th-menu")).not.toBeNull()
  })
})
