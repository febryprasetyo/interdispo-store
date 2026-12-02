import { SectionCard } from "../ui"
import { INPUT_CLASS_NAME, SURFACE_INPUT_STYLE } from "./constants"
import type { StockRowRef, VariantStockState } from "./use-variant-stock"

interface VariantStockSectionProps {
  rows: StockRowRef[]
  stock: VariantStockState
}

/** "Stok Gudang" card: per-variant stocked quantity at the main warehouse (Medusa inventory level). */
export function VariantStockSection({ rows, stock }: VariantStockSectionProps) {
  return (
    <SectionCard
      title="Stok Gudang"
      subtitle="Jumlah fisik di Gudang Pusat. Stok tersedia di storefront = stok fisik dikurangi stok yang sedang dipesan."
    >
      <div className="flex flex-col gap-3">
        {!stock.canAdjust ? (
          <p className="text-[11px] rounded-lg px-3 py-2" style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}>
            Hanya lihat: untuk mengubah stok, Anda perlu izin “Sesuaikan Stok Fisik & Simpan Opname”.
          </p>
        ) : null}
        {stock.error ? (
          <p className="text-[11px] font-medium" style={{ color: "#ef4444" }}>
            {stock.error}
          </p>
        ) : null}
        {rows.map((row) => {
          const level = stock.getLevel(row)
          const reserved = level?.reserved ?? 0
          return (
            <div key={row.key} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-3 items-center">
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: "var(--id-text)" }}>
                  {row.title || "Varian"}
                </p>
                <p className="text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                  {row.sku || "Tanpa SKU"}
                  {level?.stocked != null ? ` • dipesan ${reserved} • tersedia ${Math.max(0, level.stocked - reserved)}` : " • belum ada stok"}
                </p>
              </div>
              <input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                disabled={!stock.canAdjust}
                value={stock.getDraft(row)}
                onChange={(e) => stock.setDraft(row, e.target.value)}
                placeholder="0"
                aria-label={`Stok ${row.title || "varian"}`}
                className={`${INPUT_CLASS_NAME} font-mono disabled:opacity-60`}
                style={SURFACE_INPUT_STYLE}
              />
            </div>
          )
        })}
      </div>
    </SectionCard>
  )
}
