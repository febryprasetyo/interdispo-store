import type { ChartPoint, PeriodMode } from "./types"

export interface RevenueChartCardProps {
  trendMode: PeriodMode
  onTrendModeChange: (mode: PeriodMode) => void
  trendRange: string
  onTrendRangeChange: (range: string) => void
  hoveredBarIdx: number | null
  onHoverBar: (idx: number | null) => void
  points: ChartPoint[]
}

/**
 * Interactive GMV revenue trend bar chart comparing active vs previous period.
 */
export function RevenueChartCard({
  trendMode,
  onTrendModeChange,
  trendRange,
  onTrendRangeChange,
  hoveredBarIdx,
  onHoverBar,
  points,
}: RevenueChartCardProps) {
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
            Tren Penjualan (Top Sales Mingguan &amp; Bulanan)
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Perbandingan nilai transaksi lunas (GMV) terhadap periode sebelumnya
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                onTrendModeChange("weekly")
                onHoverBar(null)
              }}
              className="px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors"
              style={
                trendMode === "weekly"
                  ? {
                      backgroundColor: "var(--id-primary)",
                      color: "#ffffff",
                    }
                  : { color: "var(--id-text-muted)" }
              }
            >
              Mingguan
            </button>
            <button
              type="button"
              onClick={() => {
                onTrendModeChange("monthly")
                onHoverBar(null)
              }}
              className="px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors"
              style={
                trendMode === "monthly"
                  ? {
                      backgroundColor: "var(--id-primary)",
                      color: "#ffffff",
                    }
                  : { color: "var(--id-text-muted)" }
              }
            >
              Bulanan
            </button>
          </div>

          <select
            aria-label="Rentang Grafik Penjualan"
            value={trendRange}
            onChange={(e) => onTrendRangeChange(e.target.value)}
            className="h-7 px-2.5 rounded-md border text-xs font-semibold focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-tint)",
              borderColor: "var(--id-primary)",
              color: "var(--id-primary)",
            }}
          >
            <option value="nov-w4">19–26 Nov 2026</option>
            <option value="nov-full">Nov 2026 (Mgg 1–4)</option>
          </select>
        </div>
      </div>

      <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
        {/* Summary Highlights */}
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
              Penjualan Minggu Ini
            </div>
            <div
              className="text-sm font-mono font-bold tabular-nums mt-0.5"
              style={{ color: "var(--id-heading)" }}
            >
              Rp 892.450.000
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-primary)" }}
            >
              +14,2% vs minggu lalu
            </div>
          </div>

          <div>
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: "var(--id-text-muted)" }}
            >
              Penjualan Bulan Ini
            </div>
            <div
              className="text-sm font-mono font-bold tabular-nums mt-0.5"
              style={{ color: "var(--id-heading)" }}
            >
              Rp 3.428.500.000
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-primary)" }}
            >
              +18,4% vs Okt 2026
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
              Rp 168.200.000
            </div>
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--id-teal)" }}
            >
              25 Nov 2026 (1.284 order)
            </div>
          </div>
        </div>

        {/* Interactive Bar Chart */}
        <div
          className="relative rounded-lg border pt-8 px-4 pb-3"
          style={{
            borderColor: "var(--id-border)",
            backgroundColor: "var(--id-surface)",
          }}
        >
          <div className="flex items-center justify-end gap-4 text-[11px] mb-3">
            <span
              className="inline-flex items-center gap-1.5"
              style={{ color: "var(--id-text-muted)" }}
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/60" />
              Periode Sebelumnya
            </span>
            <span
              className="inline-flex items-center gap-1.5"
              style={{ color: "var(--id-text-muted)" }}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: "var(--id-primary)" }}
              />
              Periode Aktif
            </span>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 sm:gap-3">
            {points.map((point, idx) => {
              const isHovered = hoveredBarIdx === idx
              const isPeak = point.currentHeight >= 105
              return (
                <div
                  key={point.label}
                  onMouseEnter={() => onHoverBar(idx)}
                  onMouseLeave={() => onHoverBar(null)}
                  className="relative flex-1 flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  {isHovered ? (
                    <div
                      className="absolute -top-14 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1.5 rounded-lg border shadow-md whitespace-nowrap pointer-events-none text-[11px]"
                      style={{
                        backgroundColor: "var(--id-surface)",
                        borderColor: "var(--id-border)",
                        color: "var(--id-text)",
                      }}
                    >
                      <div className="font-semibold">{point.label}</div>
                      <div className="font-mono text-[10px]">
                        Aktif:{" "}
                        <span
                          className="font-bold"
                          style={{ color: "var(--id-primary)" }}
                        >
                          Rp {point.amountLabel}
                        </span>{" "}
                        ({point.growthLabel})
                      </div>
                      <div
                        className="font-mono text-[10px]"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        Sebelumnya: Rp {point.previousLabel}
                      </div>
                    </div>
                  ) : null}

                  <span
                    className="font-mono text-[10px] font-bold tabular-nums"
                    style={{ color: "var(--id-heading)" }}
                  >
                    {point.amountLabel}
                  </span>

                  <div className="flex items-end gap-1 sm:gap-1.5">
                    <div
                      className="w-3 sm:w-4 rounded-t transition-all duration-150 bg-slate-400/50"
                      style={{
                        height: `${point.previousHeight}px`,
                        opacity: isHovered ? 0.9 : 0.7,
                      }}
                    />
                    <div
                      className="w-3 sm:w-4 rounded-t transition-all duration-150"
                      style={{
                        height: `${point.currentHeight}px`,
                        backgroundColor: isPeak
                          ? "var(--id-teal)"
                          : "var(--id-primary)",
                        transform: isHovered ? "scaleY(1.04)" : "scaleY(1)",
                        transformOrigin: "bottom",
                      }}
                    />
                  </div>

                  <span
                    className="font-mono text-[10px]"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    {point.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
