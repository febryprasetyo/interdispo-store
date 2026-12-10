import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { ImageFallbackIcon, MagnifyingGlass, Plus } from "../ui"
import { searchAdminProductsApi } from "./draft-order-api"
import type { ProductSearchOption, ProductVariantOption } from "./types"

export interface DraftOrderProductPickerProps {
  disabled?: boolean
  showQtyInput?: boolean
  placeholder?: string
  maxHeightClass?: string
  onAddVariant: (product: ProductSearchOption, variant: ProductVariantOption, quantity: number) => void
}

/**
 * Reusable debounced product & variant search picker for draft order creation and editing.
 */
export function DraftOrderProductPicker({
  disabled = false,
  showQtyInput = false,
  placeholder = "Cari nama produk medis atau SKU...",
  maxHeightClass = "max-h-52",
  onAddVariant,
}: DraftOrderProductPickerProps) {
  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [products, setProducts] = useState<ProductSearchOption[]>([])
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({})

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setSearching(true)
      try {
        const list = await searchAdminProductsApi(query, 10)
        if (!cancelled) setProducts(list)
      } catch {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 280)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: "var(--id-text-muted)" }}
        >
          <MagnifyingGlass className="w-3.5 h-3.5" />
        </span>
        <input
          type="text"
          value={query}
          disabled={disabled}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border pl-8 pr-3 py-2 text-xs focus:outline-none disabled:opacity-60"
          style={{
            backgroundColor: "var(--id-surface)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        />
      </div>

      <div
        className={`rounded-lg border ${maxHeightClass} overflow-y-auto divide-y`}
        style={{ borderColor: "var(--id-border)" }}
      >
        {products.length === 0 ? (
          <p className="text-xs text-center py-4" style={{ color: "var(--id-text-muted)" }}>
            {searching ? "Mencari katalog produk..." : "Produk tidak ditemukan."}
          </p>
        ) : (
          products.map((product) =>
            product.variants.map((variant) => {
              const qtyVal = qtyMap[variant.id] ?? 1
              return (
                <div
                  key={variant.id}
                  className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  style={{ backgroundColor: "var(--id-surface)" }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {product.thumbnail ? (
                      <img
                        src={product.thumbnail}
                        alt={product.title}
                        className="w-8 h-8 rounded object-cover border shrink-0"
                        style={{ borderColor: "var(--id-border)" }}
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded border flex items-center justify-center shrink-0"
                        style={{
                          borderColor: "var(--id-border)",
                          backgroundColor: "var(--id-surface-subtle)",
                          color: "var(--id-text-muted)",
                        }}
                      >
                        <ImageFallbackIcon className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                        {product.title}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                        {variant.title}
                        {variant.sku ? ` • ${variant.sku}` : ""} •{" "}
                        <span className="font-mono">{formatRupiah(variant.unitPrice)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {showQtyInput ? (
                      <input
                        type="number"
                        min={1}
                        value={qtyVal}
                        disabled={disabled}
                        onChange={(e) =>
                          setQtyMap((prev) => ({
                            ...prev,
                            [variant.id]: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="w-14 rounded border px-2 py-1 text-xs font-mono text-center"
                        style={{
                          backgroundColor: "var(--id-surface-subtle)",
                          borderColor: "var(--id-border)",
                          color: "var(--id-text)",
                        }}
                        aria-label="Jumlah tambah"
                      />
                    ) : null}
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      disabled={disabled}
                      onClick={() => onAddVariant(product, variant, qtyVal)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah
                    </Button>
                  </div>
                </div>
              )
            })
          )
        )}
      </div>
    </div>
  )
}
