import type { CategorySalesItem, PeriodMode } from "./types"

export interface CategorySalesPanelProps {
  categories: CategorySalesItem[]
  period: PeriodMode
  onPeriodChange: (period: PeriodMode) => void
}

/**
 * Category sales share breakdown panel with payment mix summary footer.
 */
export function CategorySalesPanel({
  categories,
  period,
  onPeriodChange,
}: CategorySalesPanelProps) {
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
            <option value="monthly">Bulanan (Nov)</option>
            <option value="weekly">Mingguan (7H)</option>
          </select>
        </div>

        <div className="p-4 space-y-3">
          {categories.map((cat) => (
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
                  {cat.valueLabel}
                </span>
              </div>
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--id-surface-subtle)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, cat.percentage * 2.4)}%`,
                    backgroundColor: cat.barColor,
                  }}
                />
              </div>
            </div>
          ))}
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
          Porsi Metode Pembayaran (Midtrans Core API)
        </div>
        <div
          className="text-xs font-mono font-bold"
          style={{ color: "var(--id-primary)" }}
        >
          QRIS: 44% &nbsp;•&nbsp; Virtual Account: 38% &nbsp;•&nbsp; E-Wallet:
          18%
        </div>
      </div>
    </div>
  )
}
