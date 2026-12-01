import type { ReactNode } from "react"

export interface AdminKpiItem {
  id?: string
  label: string
  value: string | number
  sub?: string
  delta?: string
  deltaTone?: "positive" | "negative" | "neutral"
  icon?: ReactNode
  /** CSS color or `--id-*` token applied to icon and/or value highlight. */
  accent?: string
}

export interface AdminKpiStripProps {
  items: AdminKpiItem[]
  /** When true, displays "..." placeholder for card values. */
  loading?: boolean
  /** Grid column count on wide viewports (defaults to 4). */
  columns?: 2 | 3 | 4
  /** Apply the accent color to the KPI metric value as well as the icon. */
  accentValue?: boolean
  className?: string
}

const COLUMN_CLASSES: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
}

function getDeltaStyle(tone: AdminKpiItem["deltaTone"]) {
  switch (tone) {
    case "positive":
      return {
        backgroundColor: "var(--id-badge-teal-bg)",
        borderColor: "var(--id-badge-teal-border)",
        color: "var(--id-teal)",
      }
    case "negative":
      return {
        backgroundColor: "rgba(239, 68, 68, 0.12)",
        borderColor: "rgba(239, 68, 68, 0.35)",
        color: "#ef4444",
      }
    case "neutral":
    default:
      return {
        backgroundColor: "var(--id-surface-subtle)",
        borderColor: "var(--id-border)",
        color: "var(--id-text-muted)",
      }
  }
}

/**
 * Reusable KPI summary card strip for Interdispo Admin pages.
 */
export function AdminKpiStrip({
  items,
  loading = false,
  columns = 4,
  accentValue = false,
  className = "",
}: AdminKpiStripProps) {
  return (
    <div className={`grid ${COLUMN_CLASSES[columns]} gap-4 ${className}`.trim()}>
      {items.map((kpi, idx) => (
        <div
          key={kpi.id ?? `${kpi.label}-${idx}`}
          className="rounded-xl p-4 flex flex-col gap-1.5 border shadow-sm"
          style={{
            backgroundColor: "var(--id-surface)",
            borderColor: "var(--id-border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--id-text-muted)" }}
            >
              {kpi.label}
            </span>
            {kpi.icon ? (
              <span
                className="shrink-0"
                style={{ color: kpi.accent ?? "var(--id-primary)" }}
              >
                {kpi.icon}
              </span>
            ) : null}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div
              className="text-2xl font-bold font-mono tracking-tight"
              style={{
                color:
                  accentValue && kpi.accent
                    ? kpi.accent
                    : "var(--id-heading)",
              }}
            >
              {loading ? "..." : kpi.value}
            </div>
            {kpi.delta ? (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold"
                style={getDeltaStyle(kpi.deltaTone)}
              >
                {kpi.delta}
              </span>
            ) : null}
          </div>

          {kpi.sub ? (
            <div className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              {kpi.sub}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
