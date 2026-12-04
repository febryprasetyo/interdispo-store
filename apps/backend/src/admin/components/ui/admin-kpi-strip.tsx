import type { ReactNode } from "react"
import { AdminSkeleton } from "./admin-skeleton"

export interface AdminKpiItem {
  id?: string
  label: string
  value: string | number
  sub?: string
  /** Pre-formatted delta, e.g. from `formatKpiDelta` in `lib/kpi-delta.ts`. */
  delta?: string
  deltaTone?: "positive" | "negative" | "neutral"
  icon?: ReactNode
  /** @deprecated Fase 2 — ignored; KPI values use one heading color. Removed in Fase 6. */
  accent?: string
}

export interface AdminKpiStripProps {
  items: AdminKpiItem[]
  /** Shows a skeleton in place of each value. */
  loading?: boolean
  /** Column count on wide viewports (defaults to 4). */
  columns?: 2 | 3 | 4
  /** @deprecated Fase 2 — ignored. Removed in Fase 6. */
  accentValue?: boolean
  className?: string
}

const COLUMN_CLASSES: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
}

const DELTA_CLASSES: Record<NonNullable<AdminKpiItem["deltaTone"]>, string> = {
  positive: "text-ui-tag-green-text",
  negative: "text-ui-tag-red-text",
  neutral: "text-ui-fg-muted",
}

/**
 * One divided panel of KPI cells (TDD §3.2). Each cell draws its own left/top border and the
 * inner grid is shifted by -1px, so the outer edge is clipped and unused slots stay blank.
 */
export function AdminKpiStrip({ items, loading = false, columns = 4, className = "" }: AdminKpiStripProps) {
  return (
    <div className={`overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base ${className}`.trim()}>
      <div className={`-ml-px -mt-px grid ${COLUMN_CLASSES[columns]}`}>
      {items.map((kpi, idx) => (
        <div
          key={kpi.id ?? `${kpi.label}-${idx}`}
          className="flex flex-col gap-1 border-l border-t border-ui-border-base px-5 py-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium leading-5 text-ui-fg-subtle">{kpi.label}</span>
            {kpi.icon ? <span className="shrink-0 text-ui-fg-muted">{kpi.icon}</span> : null}
          </div>
          <div className="flex items-baseline gap-2">
            {loading ? (
              <AdminSkeleton height={28} width="6rem" />
            ) : (
              <span className="text-2xl font-semibold leading-8 tabular-nums text-[var(--id-heading)]">
                {kpi.value}
              </span>
            )}
            {kpi.delta && !loading ? (
              <span className={`text-xs font-medium tabular-nums ${DELTA_CLASSES[kpi.deltaTone ?? "neutral"]}`}>
                {kpi.delta}
              </span>
            ) : null}
          </div>
          {kpi.sub ? <span className="text-xs leading-4 text-ui-fg-muted">{kpi.sub}</span> : null}
        </div>
      ))}
      </div>
    </div>
  )
}
