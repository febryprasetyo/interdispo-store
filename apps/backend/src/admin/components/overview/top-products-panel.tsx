import type {
  TopProductRow,
  TopSalesPeriodMode,
  TopSalesSortMode,
} from "./types"

export interface TopProductsPanelProps {
  products: TopProductRow[]
  period: TopSalesPeriodMode
  onPeriodChange: (period: TopSalesPeriodMode) => void
  sort: TopSalesSortMode
  onSortChange: (sort: TopSalesSortMode) => void
}

/**
 * Ranked top-selling medical products table with weekly/monthly comparison.
 */
export function TopProductsPanel({
  products,
  period,
  onPeriodChange,
  sort,
  onSortChange,
}: TopProductsPanelProps) {
  return (
    <div
      className="col-span-12 xl:col-span-8 rounded-xl border shadow-sm flex flex-col overflow-hidden"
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
            Top Sales — Produk Medis Terlaris
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Peringkat SKU dengan penjualan tertinggi (Mingguan &amp; Bulanan)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter Periode Top Sales"
            value={period}
            onChange={(e) =>
              onPeriodChange(e.target.value as TopSalesPeriodMode)
            }
            className="h-7 px-2.5 rounded-md border text-xs font-semibold focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-tint)",
              borderColor: "var(--id-primary)",
              color: "var(--id-primary)",
            }}
          >
            <option value="both">Tampilkan: Keduanya</option>
            <option value="weekly">Fokus: Mingguan (7H)</option>
            <option value="monthly">Fokus: Bulanan (30H)</option>
          </select>

          <select
            aria-label="Urutkan Top Sales"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as TopSalesSortMode)}
            className="h-7 px-2.5 rounded-md border text-xs font-medium focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <option value="gmv">Urutkan: GMV</option>
            <option value="units">Urutkan: Unit</option>
          </select>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="p-8 text-center space-y-1">
          <div
            className="text-sm font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Tidak ada SKU pada kategori ini
          </div>
          <p
            className="text-xs"
            style={{ color: "var(--id-text-muted)" }}
          >
            Pilih &ldquo;Semua Kategori (6)&rdquo; pada filter kategori di atas
            untuk melihat seluruh peringkat produk.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr
                className="border-b"
                style={{
                  backgroundColor: "var(--id-table-head)",
                  borderColor: "var(--id-border)",
                }}
              >
                <th className="py-2.5 px-4">Peringkat &amp; Produk Medis</th>
                <th className="py-2.5 px-3">Izin Edar</th>
                <th className="py-2.5 px-3">Mingguan (7H)</th>
                <th className="py-2.5 px-3">Bulanan (30H)</th>
                <th className="py-2.5 px-4">Total GMV &amp; Porsi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((row, idx) => (
                <tr
                  key={row.sku}
                  className="border-b last:border-b-0 transition-colors"
                  style={{ borderColor: "var(--id-border)" }}
                >
                  <td className="py-3 px-4">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      #{idx + 1} &nbsp;{row.name}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {row.category} • {row.pack}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className="px-2 py-0.5 rounded border font-mono text-[11px] font-medium whitespace-nowrap"
                      style={{
                        backgroundColor: "var(--id-surface-subtle)",
                        borderColor: "var(--id-border)",
                        color: "var(--id-heading)",
                      }}
                    >
                      {row.akd}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-mono tabular-nums font-semibold"
                      style={{
                        color:
                          period === "weekly"
                            ? "var(--id-primary)"
                            : "var(--id-text)",
                      }}
                    >
                      {row.wkUnits.toLocaleString("id-ID")} {row.unitName}
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      7 hari
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-mono tabular-nums font-semibold"
                      style={{
                        color:
                          period === "monthly"
                            ? "var(--id-primary)"
                            : "var(--id-heading)",
                      }}
                    >
                      {row.moUnits.toLocaleString("id-ID")} {row.unitName}
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      30 hari
                    </div>
                  </td>
                  <td className="py-3 px-4 min-w-[150px]">
                    <div
                      className="font-mono font-bold tabular-nums"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {period === "weekly" ? row.wkGmv : row.moGmv} ({row.share}
                      %)
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden"
                      style={{ backgroundColor: "var(--id-tint)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${row.pct}%`,
                          backgroundColor: "var(--id-primary)",
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
