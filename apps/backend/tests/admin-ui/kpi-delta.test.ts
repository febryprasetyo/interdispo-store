import { computeDeltaPercent, formatKpiDelta } from "../../src/admin/lib/kpi-delta"

describe("formatKpiDelta", () => {
  it("formats positive values with a plus sign and Indonesian decimal comma", () => {
    expect(formatKpiDelta(8.24)).toEqual({ text: "+8,2%", tone: "positive" })
  })

  it("formats negative values with a true minus sign (U+2212)", () => {
    expect(formatKpiDelta(-1.36)).toEqual({ text: "−1,4%", tone: "negative" })
  })

  it("formats zero, and values that round to zero, as neutral 0%", () => {
    expect(formatKpiDelta(0)).toEqual({ text: "0%", tone: "neutral" })
    expect(formatKpiDelta(0.04)).toEqual({ text: "0%", tone: "neutral" })
    expect(formatKpiDelta(-0.04)).toEqual({ text: "0%", tone: "neutral" })
  })

  it("drops a trailing ,0 and groups thousands", () => {
    expect(formatKpiDelta(12)).toEqual({ text: "+12%", tone: "positive" })
    expect(formatKpiDelta(1250.5)).toEqual({ text: "+1.250,5%", tone: "positive" })
  })

  it("returns null when there is no comparable value", () => {
    expect(formatKpiDelta(null)).toBeNull()
    expect(formatKpiDelta(undefined)).toBeNull()
    expect(formatKpiDelta(Number.NaN)).toBeNull()
    expect(formatKpiDelta(Number.POSITIVE_INFINITY)).toBeNull()
  })
})

describe("computeDeltaPercent", () => {
  it("returns the percent change from previous to current", () => {
    expect(computeDeltaPercent(110, 100)).toBeCloseTo(10)
    expect(computeDeltaPercent(75, 100)).toBeCloseTo(-25)
  })

  it("returns null when the previous period is zero or missing", () => {
    expect(computeDeltaPercent(50, 0)).toBeNull()
    expect(computeDeltaPercent(50, null)).toBeNull()
  })
})
