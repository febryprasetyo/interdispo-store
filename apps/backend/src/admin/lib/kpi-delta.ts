/** KPI period-over-period delta helpers (TDD §3.2). Pure, Indonesian number format. */

export type KpiDeltaTone = "positive" | "negative" | "neutral"

export interface KpiDelta {
  text: string
  tone: KpiDeltaTone
}

const MINUS = "−"
const FORMAT = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 0 })

/** Percent change from `previous` to `current`; null when there is no base to compare against. */
export function computeDeltaPercent(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

/** Format a percent delta as `+8,2%`, `−1,4%` or `0%`, with the matching tone. */
export function formatKpiDelta(percent: number | null | undefined): KpiDelta | null {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return null
  const rounded = Math.round(percent * 10) / 10
  if (rounded === 0) return { text: "0%", tone: "neutral" }
  const magnitude = FORMAT.format(Math.abs(rounded))
  return rounded > 0
    ? { text: `+${magnitude}%`, tone: "positive" }
    : { text: `${MINUS}${magnitude}%`, tone: "negative" }
}
