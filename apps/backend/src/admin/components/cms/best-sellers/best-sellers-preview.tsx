import type { BestSellersConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../../lib/format"
import type { CmsLookupProduct } from "../shared"

interface Props {
  value: BestSellersConfig
  products: CmsLookupProduct[]
}

export function BestSellersPreview({ value, products }: Props) {
  if (!value.enabled) {
    return (
      <p className="text-xs py-8 text-center rounded-xl" style={{ color: "var(--id-text-muted)", border: "1px dashed var(--id-border)" }}>
        Bagian Produk Terlaris disembunyikan dari beranda.
      </p>
    )
  }

  const slots =
    value.selectionMode === "manual"
      ? value.productIds.slice(0, Math.min(value.maxItems, 6)).map((id) => products.find((p) => p.id === id) ?? null)
      : Array.from({ length: Math.min(value.maxItems, 6) }, () => null)

  return (
    <div className="rounded-2xl p-4 flex flex-col gap-3" style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0" }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: "#01244D" }}>
            {value.heading || "Produk Terlaris"}
          </p>
          {value.subheading ? (
            <p className="text-[11px] mt-0.5 line-clamp-2" style={{ color: "#475569" }}>
              {value.subheading}
            </p>
          ) : null}
        </div>
        <span className="text-[10px] font-semibold shrink-0" style={{ color: "#014EA2" }}>
          {value.ctaLabel}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {slots.map((p, i) => (
          <div key={i} className="bg-white rounded-lg p-2 flex flex-col gap-1" style={{ border: "1px solid #E2E8F0" }}>
            {p ? (
              <>
                <img src={p.imageUrl} alt="" className="w-full aspect-square object-cover rounded" />
                <span className="text-[10px] font-semibold line-clamp-2" style={{ color: "#0F172A" }}>
                  {p.title}
                </span>
                <span className="text-[10px] font-bold" style={{ color: "#014EA2" }}>
                  {formatRupiah(p.price)}
                </span>
              </>
            ) : (
              <span className="text-[10px] text-center py-6" style={{ color: "#64748B" }}>
                {value.selectionMode === "manual" ? "Produk tidak tersedia" : "Otomatis (terlaris)"}
              </span>
            )}
          </div>
        ))}
      </div>
      {value.maxItems > 6 ? (
        <p className="text-[10px] text-center" style={{ color: "#64748B" }}>
          +{value.maxItems - 6} slot lainnya tampil di slider beranda (total {value.maxItems} produk)
        </p>
      ) : null}
    </div>
  )
}
