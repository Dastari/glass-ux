import { describe, expect, it } from "vitest"
import { pivotCounts } from "./pivot-counts.js"

const items = [
  { site: "Harbour", stage: "logged" },
  { site: "Harbour", stage: "logged" },
  { site: "Harbour", stage: "done" },
  { site: "Cedar", stage: "logged" },
]

describe("pivotCounts", () => {
  it("counts cells, rows, columns and the total", () => {
    const counts = pivotCounts(items, (item) => item.site, (item) => item.stage)
    expect(counts.get("Harbour", "logged")).toBe(2)
    expect(counts.get("Cedar", "done")).toBe(0)
    expect(counts.row("Harbour")).toBe(3)
    expect(counts.column("logged")).toBe(3)
    expect(counts.max).toBe(2)
    expect(counts.total).toBe(4)
  })

  it("keeps max at 1 with nothing to count", () => {
    expect(pivotCounts([], String, String).max).toBe(1)
  })
})
