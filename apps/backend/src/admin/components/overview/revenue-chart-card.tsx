import { useMemo } from "react"
import { formatRupiah } from "../../lib/format"
import type { AdminOverviewKpis, ChartPoint, PeriodMode } from "./types"

export interface RevenueChartCardProps {
  period: PeriodMode
  onPeriodChange: (mode: PeriodMode) => void
  hoveredBarIdx: number | null
  onHoverBar: (idx: number | null) => void
  points: ChartPoint[]
  kpis: AdminOverviewKpis | null
  periodDays: number
}

/**
 * Interactive daily GMV revenue & order count bar chart powered by live `/admin/overview`.
 */
export function RevenueChartCard({
  period,
  onPeriodChange,
  hoveredBarIdx,
  onHoverBar,
  points,
  kpis,
  periodDays,
}: RevenueChartCardProps) {
  const peakPoint = useMemo(() => {
    if (points.length === 0) return null
    return points.reduce((best, cur) =>
      cur.revenue > best.revenue ? cur : best
    )
  }, [points])

  const maxRevenue = useMemo(
    () => Math.max(...points.map((p) => p.revenue), 0),
    [points]
  )

  return (
    <div
      className="col-span-12 xl:col-span-8 rounded-xl border shadow-sm flex flex-col"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div
        className="p-4 border-b flex flex-wrap items-center justify-between gap-3"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div>
          <h3
            className="text-sm font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Tren Penjualan Harian ({periodDays} Hari Terakhir)
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Pendapatan dan jumlah pesanan per hari
          </p>
        </div>

        <div
          className="inline-flex p-0.5 rounded-md border text-xs"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              onPeriodChange("weekly")
              onHoverBar(null)
            }}
            className="px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors"
            style={
              period === "weekly"
                ? { backgroundColor: "var(--id-primary)", color: "#ffffff" }
                : { color: "var(--id-text-muted)" }
            }
          >
            7 Hari
          </button>
          <button
            type="button"
            onClick={() => {
              onPeriodChange("monthly")
              onHoverBar(null)
            }}
            className="px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors"
            style={
              period === "monthly"
                ? { backgroundColor: "var(--id-primary)", color: "#ffffff" }
                : { color: "var(--id-text-muted)" }
            }
          >
            30 Hari
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-3 rounded-lg border"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
          }}
        >
          <div>
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: "var(--id-text-muted)" }}
            >
              Total Pendapatan
            </div>
            <div
              className="text-sm font-mono font-bold tabular-nums mt-0.5"
              style={{ color: "var(--id-heading)" }}
            >
              {kpis ? formatRupiah(kpis.totalRevenue) : "—"}
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-primary)" }}
            >
              {kpis ? `${kpis.paidOrdersCount} pesanan lunas` : "Memuat..."}
            </div>
          </div>

          <div>
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: "var(--id-text-muted)" }}
            >
              Total Pesanan Masuk
            </div>
            <div
              className="text-sm font-mono font-bold tabular-nums mt-0.5"
              style={{ color: "var(--id-heading)" }}
            >
              {kpis ? kpis.totalOrders.toLocaleString("id-ID") : "—"}
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-primary)" }}
            >
              Rata-rata {kpis ? formatRupiah(kpis.averageOrderValue) : "—"}
            </div>
          </div>

          <div>
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: "var(--id-text-muted)" }}
            >
              Puncak Penjualan Harian
            </div>
            <div
              className="text-sm font-mono font-bold tabular-nums mt-0.5"
              style={{ color: "var(--id-heading)" }}
            >
              {peakPoint ? peakPoint.revenueLabel : "—"}
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-teal)" }}
            >
              {peakPoint
                ? `${peakPoint.label} (${peakPoint.ordersCount} pesanan)`
                : "Belum ada transaksi"}
            </div>
          </div>
        </div>

        <div
          className="relative rounded-lg border pt-8 px-4 pb-3"
          style={{
            borderColor: "var(--id-border)",
            backgroundColor: "var(--id-surface)",
          }}
        >
          {points.length === 0 ? (
            <div
              className="h-44 flex items-center justify-center text-xs"
              style={{ color: "var(--id-text-muted)" }}
            >
              Belum ada data tren penjualan untuk rentang waktu ini.
            </div>
          ) : (
            <div className="h-44 flex items-end justify-between gap-1.5 sm:gap-2 overflow-x-auto">
              {points.map((point, idx) => {
                const isHovered = hoveredBarIdx === idx
                const isPeak = maxRevenue > 0 && point.revenue === maxRevenue
                return (
                  <div
                    key={point.date}
                    onMouseEnter={() => onHoverBar(idx)}
                    onMouseLeave={() => onHoverBar(null)}
                    className="relative flex-1 min-w-[20px] flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    {isHovered ? (
                      <div
                        className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1.5 rounded-lg border shadow-md whitespace-nowrap pointer-events-none text-[11px]"
                        style={{
                          backgroundColor: "var(--id-surface)",
                          borderColor: "var(--id-border)",
                          color: "var(--id-text)",
                        }}
                      >
                        <div className="font-semibold">{point.label}</div>
                        <div
                          className="font-mono text-[10px] font-bold"
                          style={{ color: "var(--id-primary)" }}
                        >
                          {point.revenueLabel}
                        </div>
                        <div
                          className="font-mono text-[10px]"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          {point.ordersCount} pesanan
                        </div>
                      </div>
                    ) : null}

                    <div
                      className="w-full max-w-[24px] rounded-t transition-all duration-150"
                      style={{
                        height: `${point.heightPx}px`,
                        backgroundColor: isPeak
                          ? "var(--id-teal)"
                          : "var(--id-primary)",
                        transform: isHovered ? "scaleY(1.04)" : "scaleY(1)",
                        transformOrigin: "bottom",
                      }}
                    />

                    <span
                      className="font-mono text-[10px] truncate max-w-full"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {point.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
