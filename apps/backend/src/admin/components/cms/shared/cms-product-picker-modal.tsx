import { useEffect, useState } from "react"
import { formatRupiah } from "../../../lib/format"
import { AdminModal, SearchIcon, SpinnerIcon } from "../../ui"
import { type CmsLookupProduct, searchAdminProducts } from "./cms-api"
import { cmsInputClass, cmsInputStyle } from "./cms-form-controls"

interface CmsProductPickerModalProps {
  open: boolean
  onClose: () => void
  selectedIds: string[]
  maxItems: number
  onConfirm: (ids: string[]) => void
  title?: string
}

/** Searchable multi-select of published products (order = click order, capped at maxItems). */
export function CmsProductPickerModal({ open, onClose, selectedIds, maxItems, onConfirm, title }: CmsProductPickerModalProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<CmsLookupProduct[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<string[]>(selectedIds)

  useEffect(() => {
    if (open) setPicked(selectedIds)
  }, [open, selectedIds])

  useEffect(() => {
    if (!open) return
    const handle = setTimeout(() => {
      setLoading(true)
      setError(null)
      searchAdminProducts({ q: query.trim() || undefined, limit: 40 })
        .then(setResults)
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(handle)
  }, [open, query])

  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= maxItems ? cur : [...cur, id]))

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      size="2xl"
      title={title ?? "Pilih Produk"}
      subtitle={`Pilih maksimal ${maxItems} produk. Urutan tampil mengikuti urutan klik.`}
      footer={
        <div className="flex items-center justify-between gap-3 w-full">
          <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            {picked.length}/{maxItems} produk dipilih
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ ...cmsInputStyle, backgroundColor: "var(--id-surface-subtle)" }}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm(picked)
                onClose()
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
            >
              Gunakan Pilihan
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--id-text-muted)" }}>
            <SearchIcon className="w-3.5 h-3.5" />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama produk, SKU, atau kategori..."
            className={`${cmsInputClass} pl-8`}
            style={cmsInputStyle}
          />
        </div>
        {error ? (
          <p className="text-xs" style={{ color: "#ef4444" }}>
            {error}
          </p>
        ) : null}
        <div className="max-h-[420px] overflow-y-auto flex flex-col gap-1.5">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--id-text-muted)" }}>
              <SpinnerIcon className="w-4 h-4 animate-spin" /> Memuat produk...
            </div>
          ) : results.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: "var(--id-text-muted)" }}>
              Produk tidak ditemukan.
            </p>
          ) : (
            results.map((p) => {
              const order = picked.indexOf(p.id)
              const active = order >= 0
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  className="flex items-center gap-3 p-2 rounded-lg text-left cursor-pointer"
                  style={{
                    border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                    backgroundColor: active ? "var(--id-tint)" : "var(--id-surface)",
                  }}
                >
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: active ? "var(--id-primary)" : "var(--id-surface-subtle)",
                      color: active ? "var(--id-on-primary)" : "var(--id-text-muted)",
                    }}
                  >
                    {active ? order + 1 : ""}
                  </span>
                  <img src={p.imageUrl} alt="" className="w-10 h-10 rounded-md object-cover shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-xs font-semibold truncate" style={{ color: "var(--id-text)" }}>
                      {p.title}
                    </span>
                    <span className="block text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                      {p.sku || "-"} &bull; {p.categoryName} &bull; Stok {p.stock}
                    </span>
                  </span>
                  <span className="text-xs font-bold shrink-0" style={{ color: "var(--id-text)" }}>
                    {formatRupiah(p.price)}
                    {p.discountPercent ? (
                      <span className="ml-1 text-[10px]" style={{ color: "var(--id-teal)" }}>
                        -{p.discountPercent}%
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </AdminModal>
  )
}
