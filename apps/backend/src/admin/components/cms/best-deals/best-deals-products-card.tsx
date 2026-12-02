import { useState } from "react"
import type { BestDealsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../../lib/format"
import { SectionCard } from "../../ui"
import { CmsProductPickerModal, CmsSelectField, CmsTextField, type CmsLookupProduct } from "../shared"

interface Props {
  value: BestDealsConfig
  disabled: boolean
  products: CmsLookupProduct[]
  onChange: (updater: (cur: BestDealsConfig) => BestDealsConfig) => void
}

export function BestDealsProductsCard({ value, disabled, products, onChange }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const set = (patch: Partial<BestDealsConfig>) => onChange((cur) => ({ ...cur, ...patch }))
  const move = (from: number, to: number) =>
    onChange((cur) => {
      if (to < 0 || to >= cur.productIds.length) return cur
      const ids = [...cur.productIds]
      const [m] = ids.splice(from, 1)
      ids.splice(to, 0, m)
      return { ...cur, productIds: ids }
    })

  return (
    <SectionCard number={2} title="Produk Promo" subtitle="Pilih manual atau biarkan sistem memilih produk dengan diskon tertinggi.">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsSelectField
            label="Mode Pemilihan"
            value={value.selectionMode}
            disabled={disabled}
            options={[
              { value: "auto_discount", label: "Otomatis: diskon tertinggi" },
              { value: "manual", label: "Manual: pilih produk" },
            ]}
            onChange={(v) => set({ selectionMode: v })}
          />
          <CmsTextField
            label="Jumlah Produk Maksimal"
            type="number"
            value={String(value.maxItems)}
            disabled={disabled}
            hint="1 sampai 5 produk."
            onChange={(v) => set({ maxItems: Math.min(Math.max(Number(v) || 1, 1), 5) })}
          />
        </div>

        {value.selectionMode === "manual" ? (
          <>
            <div className="flex flex-col gap-1.5">
              {value.productIds.length === 0 ? (
                <p className="text-xs py-4 text-center rounded-lg" style={{ color: "var(--id-text-muted)", border: "1px dashed var(--id-border)" }}>
                  Belum ada produk dipilih.
                </p>
              ) : (
                value.productIds.map((id, index) => {
                  const p = products.find((x) => x.id === id)
                  return (
                    <div key={id} className="flex items-center gap-2 p-2 rounded-lg" style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}>
                      <span className="w-5 text-[11px] font-bold text-center" style={{ color: "var(--id-text-muted)" }}>
                        {index + 1}
                      </span>
                      {p ? <img src={p.imageUrl} alt="" className="w-8 h-8 rounded object-cover" /> : null}
                      <span className="flex-1 min-w-0 text-xs truncate" style={{ color: "var(--id-text)" }}>
                        {p ? p.title : `${id} (tidak tersedia / belum terbit)`}
                      </span>
                      {p ? (
                        <span className="text-[11px] font-semibold" style={{ color: "var(--id-text)" }}>
                          {formatRupiah(p.price)}
                        </span>
                      ) : null}
                      <button type="button" disabled={disabled || index === 0} onClick={() => move(index, index - 1)} className="px-1.5 text-[11px] cursor-pointer disabled:opacity-30" style={{ color: "var(--id-text)" }}>
                        Naik
                      </button>
                      <button
                        type="button"
                        disabled={disabled || index === value.productIds.length - 1}
                        onClick={() => move(index, index + 1)}
                        className="px-1.5 text-[11px] cursor-pointer disabled:opacity-30"
                        style={{ color: "var(--id-text)" }}
                      >
                        Turun
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange((cur) => ({ ...cur, productIds: cur.productIds.filter((x) => x !== id) }))}
                        className="px-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-30"
                        style={{ color: "#ef4444" }}
                      >
                        Hapus
                      </button>
                    </div>
                  )
                })
              )}
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setPickerOpen(true)}
              className="self-start px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
            >
              Pilih Produk
            </button>
            {value.productIds.length > value.maxItems ? (
              <p className="text-[11px]" style={{ color: "#d97706" }}>
                Hanya {value.maxItems} produk pertama yang tampil di storefront.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-xs leading-relaxed" style={{ color: "var(--id-text-muted)" }}>
            Sistem menampilkan produk terbit dengan label promo terlebih dahulu, lalu diskon (harga coret) tertinggi, maksimal {value.maxItems} produk.
          </p>
        )}

        <CmsProductPickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          selectedIds={value.productIds}
          maxItems={5}
          title="Pilih Produk Penawaran Spesial"
          onConfirm={(ids) => set({ productIds: ids })}
        />
      </div>
    </SectionCard>
  )
}
