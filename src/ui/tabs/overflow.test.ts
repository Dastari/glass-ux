import { describe, expect, it } from "vitest"
import { fitItems, isTight } from "./overflow.js"

const widths = [100, 100, 100, 100, 100]

describe("fitItems", () => {
  it("keeps everything when it all fits", () => {
    expect(fitItems({ widths, available: 540, gap: 10, moreWidth: 60, keep: 0 })).toEqual([0, 1, 2, 3, 4])
  })

  it("keeps the longest prefix that fits beside the trigger", () => {
    // 3 items (330 incl. gaps) + trigger 60 = 390 ≤ 400
    expect(fitItems({ widths, available: 400, gap: 10, moreWidth: 60, keep: 0 })).toEqual([0, 1, 2])
  })

  it("swaps the kept item in at the end of the prefix", () => {
    expect(fitItems({ widths, available: 400, gap: 10, moreWidth: 60, keep: 4 })).toEqual([0, 1, 4])
  })

  it("never hides the kept item, even when nothing else fits", () => {
    expect(fitItems({ widths, available: 80, gap: 10, moreWidth: 60, keep: 3 })).toEqual([3])
  })

  it("works without a kept item", () => {
    expect(fitItems({ widths, available: 290, gap: 10, moreWidth: 60, keep: -1 })).toEqual([0, 1])
  })

  it("respects uneven widths without reordering", () => {
    expect(fitItems({ widths: [80, 200, 60, 90], available: 300, gap: 0, moreWidth: 50, keep: 2 })).toEqual([0, 2])
  })
})

describe("isTight", () => {
  it("is true only when the kept item has no room by itself beside the trigger", () => {
    expect(isTight({ widths, available: 170, gap: 10, moreWidth: 60, keep: 3 })).toBe(false)
    expect(isTight({ widths, available: 160, gap: 10, moreWidth: 60, keep: 3 })).toBe(true)
  })

  it("measures a single item against the whole box, and nothing without a kept item", () => {
    expect(isTight({ widths: [100], available: 100, gap: 10, moreWidth: 60, keep: 0 })).toBe(false)
    expect(isTight({ widths: [100], available: 90, gap: 10, moreWidth: 60, keep: 0 })).toBe(true)
    expect(isTight({ widths, available: 90, gap: 10, moreWidth: 60, keep: -1 })).toBe(false)
  })

  it("is false while everything fits", () => {
    expect(isTight({ widths: [50, 50], available: 110, gap: 10, moreWidth: 60, keep: 0 })).toBe(false)
  })
})
