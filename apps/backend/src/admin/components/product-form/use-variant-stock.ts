import { useCallback, useEffect, useState } from "react"
import { useAdminAccess } from "../../lib/admin-access"
import { fetchMainLocationId, fetchVariantStock, setVariantStock, type VariantStockLevel } from "./variant-stock-api"

/** A variant as known by the form; `variantId` is set for variants that already exist in Medusa. */
export interface StockRowRef {
  key: string
  title: string
  sku: string
  variantId?: string
}

/** Loads per-variant warehouse stock and writes changes after the product is saved. */
export function useVariantStock(productId?: string) {
  const { can } = useAdminAccess()
  const canAdjust = can("action.adjust_inventory")
  const [locationId, setLocationId] = useState<string | null>(null)
  const [levels, setLevels] = useState<VariantStockLevel[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const loc = await fetchMainLocationId()
        if (cancelled) return
        setLocationId(loc)
        if (!productId) return
        const current = await fetchVariantStock(productId, loc)
        if (cancelled) return
        setLevels(current)
        setDrafts(Object.fromEntries(current.map((l) => [l.variantId, l.stocked === null ? "" : String(l.stocked)])))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Gagal memuat stok varian.")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [productId])

  const draftKey = (row: StockRowRef) => row.variantId ?? row.key
  const getDraft = useCallback((row: StockRowRef) => drafts[draftKey(row)] ?? "", [drafts])
  const getLevel = useCallback((row: StockRowRef) => levels.find((l) => l.variantId === row.variantId), [levels])
  const setDraft = useCallback((row: StockRowRef, value: string) => {
    setDrafts((cur) => ({ ...cur, [draftKey(row)]: value.replace(/[^\d]/g, "") }))
  }, [])

  /** Applies changed stock values to the saved product's variants (matched by id, then title/SKU). */
  const syncStock = useCallback(
    async (savedProductId: string, rows: StockRowRef[]) => {
      if (!canAdjust) return 0
      const loc = locationId ?? (await fetchMainLocationId())
      if (!loc) throw new Error("Lokasi gudang belum diatur, jadi stok belum bisa disimpan.")
      const fresh = await fetchVariantStock(savedProductId, loc)
      let updated = 0
      for (const row of rows) {
        const draft = drafts[draftKey(row)]
        if (draft === undefined || draft === "") continue
        const quantity = Math.max(0, Math.floor(Number(draft)))
        const level =
          fresh.find((l) => row.variantId && l.variantId === row.variantId) ??
          fresh.find((l) => !row.variantId && ((row.sku && l.sku === row.sku) || l.title === row.title)) ??
          (fresh.length === 1 && rows.length === 1 ? fresh[0] : undefined)
        if (!level || level.stocked === quantity) continue
        await setVariantStock(savedProductId, level, loc, quantity)
        updated++
      }
      return updated
    },
    [canAdjust, drafts, locationId]
  )

  return { canAdjust, error, getDraft, getLevel, setDraft, syncStock }
}

export type VariantStockState = ReturnType<typeof useVariantStock>
