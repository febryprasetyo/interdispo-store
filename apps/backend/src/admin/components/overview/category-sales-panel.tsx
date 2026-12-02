import type { CategorySalesItem, PeriodMode } from "./types"

export interface CategorySalesPanelProps {
  categories: CategorySalesItem[]
  period: PeriodMode
  onPeriodChange: (period: PeriodMode) => void
  periodDays: number
}

/**
 * Category sales share breakdown panel powered by live `/admin/overview`.
 */
export function CategorySalesPanel({
  categories,
  period,
  onPeriodChange,
  periodDays,
}: CategorySalesPanelProps) {
  const totalOrders = categories.reduce((sum, c) => sum + c.ordersCount, 0)

  return (
    <div
      className="col-span-12 xl:col-span-4 rounded-xl border shadow-sm flex flex-col justify-between"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div>
        <div
          className="p-4 border-b flex items-center justify-between gap-2"
          style={{ borderColor: "var(--id-border)" }}
        >
          <h3
            className="text-sm font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Penjualan per Kategori
          </h3>
          <select
            aria-label="Periode Kategori"
            value={period}
            onChange={(e) => onPeriodChange(e.target.value as PeriodMode)}
            className="h-7 px-2 rounded-md border text-xs font-semibold focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-tint)",
              borderColor: "var(--id-primary)",
              color: "var(--id-primary)",
            }}
          >
            <option value="monthly">30 Hari</option>
            <option value="weekly">7 Hari</option>
          </select>
        </div>

        <div className="p-4 space-y-3">
          {categories.length === 0 ? (
            <div
              className="py-8 text-center text-xs"
              style={{ color: "var(--id-text-muted)" }}
            >
              Belum ada penjualan kategori pada periode ini.
            </div>
          ) : (
            categories.map((cat) => (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span
                    className="font-semibold truncate"
                    style={{ color: "var(--id-text)" }}
                  >
                    {cat.name}
                  </span>
                  <span
                    className="font-mono font-bold tabular-nums shrink-0"
                    style={{ color: "var(--id-heading)" }}
                  >
                    {cat.revenueLabel} ({cat.percentage}%)
                  </span>
                </div>
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: "var(--id-surface-subtle)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(4, cat.percentage))}%`,
                      backgroundColor: cat.barColor,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div
        className="p-4 border-t space-y-1"
        style={{
          borderColor: "var(--id-border)",
          backgroundColor: "var(--id-surface-subtle)",
        }}
      >
        <div
          className="text-[10px] font-mono font-bold uppercase"
          style={{ color: "var(--id-text-muted)" }}
        >
          Ringkasan Kategori ({periodDays} Hari)
        </div>
        <div
          className="text-xs font-mono font-bold"
          style={{ color: "var(--id-primary)" }}
        >
          {categories.length} Kategori Aktif •{" "}
          {totalOrders.toLocaleString("id-ID")} Transaksi Item
        </div>
      </div>
    </div>
  )
}
