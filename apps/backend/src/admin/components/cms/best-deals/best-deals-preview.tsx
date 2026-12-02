import type { BestDealsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../../lib/format"
import type { CmsLookupProduct } from "../shared"

const ZapIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor" aria-hidden="true">
    <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
  </svg>
)

interface Props {
  value: BestDealsConfig
  products: CmsLookupProduct[]
}

export function BestDealsPreview({ value, products }: Props) {
  const expired =
    value.countdownMode === "fixed_deadline" && (!value.countdownEndAt || Date.parse(value.countdownEndAt) <= Date.now())
  const hidden = !value.enabled || (expired && value.expiredBehavior === "hide_section")
  const showTimer = value.countdownMode !== "hidden" && !expired
  const slots = value.selectionMode === "manual"
    ? value.productIds.slice(0, value.maxItems).map((id) => products.find((p) => p.id === id) ?? null)
    : Array.from({ length: value.maxItems }, () => null)

  if (hidden) {
    return (
      <p className="text-xs py-8 text-center rounded-xl" style={{ color: "var(--id-text-muted)", border: "1px dashed var(--id-border)" }}>
        Bagian Penawaran Spesial disembunyikan dari beranda.
      </p>
    )
  }

  return (
    <div className="rounded-2xl p-4 flex flex-col gap-3" style={{ backgroundColor: "#EEF5FC", border: "1px solid #D4E4F7" }}>
      <div className="flex flex-wrap items-center gap-2">
        {value.badgeLabel ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: "#DD0E1A" }}>
            <ZapIcon />
            {value.badgeLabel}
          </span>
        ) : null}
        <span className="text-sm font-bold" style={{ color: "#01244D" }}>
          {value.heading}
        </span>
        {showTimer ? (
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: "#DD0E1A" }}>
            {value.countdownMode === "daily_midnight" ? "HH : MM : SS" : "Hitung mundur aktif"}
          </span>
        ) : null}
        <span className="ml-auto text-[10px] font-semibold" style={{ color: "#014EA2" }}>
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
                {value.selectionMode === "manual" ? "Produk tidak tersedia" : "Otomatis (diskon tertinggi)"}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
