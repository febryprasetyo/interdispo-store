import type { TopProductRow, TopSalesSortMode } from "./types"

export interface TopProductsPanelProps {
  products: TopProductRow[]
  sort: TopSalesSortMode
  onSortChange: (sort: TopSalesSortMode) => void
  periodDays: number
}

/**
 * Ranked top-selling medical products table powered by live `/admin/overview`.
 */
export function TopProductsPanel({
  products,
  sort,
  onSortChange,
  periodDays,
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
            Produk Terlaris
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Peringkat SKU dengan penjualan tertinggi ({periodDays} hari
            terakhir)
          </p>
        </div>

        <select
          aria-label="Urutkan produk terlaris"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as TopSalesSortMode)}
          className="h-7 px-2.5 rounded-md border text-xs font-medium focus:outline-none cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="gmv">Urutkan: Omzet</option>
          <option value="units">Urutkan: Unit Terjual</option>
        </select>
      </div>

      {products.length === 0 ? (
        <div className="p-8 text-center space-y-1">
          <div
            className="text-sm font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Belum ada data penjualan produk
          </div>
          <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            Tidak ada transaksi produk pada filter kategori dan rentang waktu
            yang dipilih.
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
                <th className="py-2.5 px-4">Produk</th>
                <th className="py-2.5 px-3">Izin Edar</th>
                <th className="py-2.5 px-3">Unit Terjual</th>
                <th className="py-2.5 px-4">Omzet &amp; Kontribusi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((row, idx) => (
                <tr
                  key={`${row.productId}-${row.sku}`}
                  className="border-b last:border-b-0 transition-colors"
                  style={{ borderColor: "var(--id-border)" }}
                >
                  <td className="py-3 px-4">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      #{idx + 1} &nbsp;{row.title}
                    </div>
                    <div
                      className="text-[11px] font-mono"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {row.categoryName} • {row.sku}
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
                      {row.nieAkdAkl || "—"}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-mono tabular-nums font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {row.unitsSold.toLocaleString("id-ID")} unit
                    </div>
                  </td>
                  <td className="py-3 px-4 min-w-[160px]">
                    <div
                      className="font-mono font-bold tabular-nums"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {row.revenueLabel} ({row.share}%)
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
