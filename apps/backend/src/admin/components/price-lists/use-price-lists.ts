import { toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  batchPriceListPricesApi,
  createPriceListApi,
  deletePriceListApi,
  getPriceListApi,
  listPriceListsApi,
  searchProductVariantsApi,
  updatePriceListApi,
} from "./price-list-api"
import {
  getPriceListPriceCount,
  type PriceListKpiSummary,
  type PriceListMutationInput,
  type PriceListRecord,
  type PriceListStatusFilter,
  type ProductVariantOption,
  type VariantPriceCreateInput,
  type VariantPriceUpdateInput,
} from "./types"

export function usePriceLists(limit = 20) {
  const [priceLists, setPriceLists] = useState<PriceListRecord[]>([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [statusFilter, setStatusFilterState] = useState<PriceListStatusFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const setStatusFilter = useCallback((next: PriceListStatusFilter) => {
    setStatusFilterState(next)
    setOffset(0)
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listPriceListsApi({
        q: debouncedQuery || undefined,
        status: statusFilter,
        limit,
        offset,
      })
      setPriceLists(data.price_lists)
      setTotal(data.count)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar harga.")
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, statusFilter, limit, offset])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const kpi = useMemo<PriceListKpiSummary>(() => {
    let activeCount = 0
    let draftCount = 0
    let totalSpecialPrices = 0
    for (const item of priceLists) {
      if (item.status === "active") activeCount += 1
      else draftCount += 1
      totalSpecialPrices += getPriceListPriceCount(item)
    }
    return {
      totalPriceLists: total,
      activeCount,
      draftCount,
      totalSpecialPrices,
    }
  }, [priceLists, total])

  const createPriceList = async (input: PriceListMutationInput) => {
    setSaving(true)
    try {
      const created = await createPriceListApi(input)
      toast.success(`Daftar harga "${created.title}" berhasil dibuat.`)
      await refresh()
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat daftar harga.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const updatePriceList = async (id: string, input: PriceListMutationInput) => {
    setSaving(true)
    try {
      const updated = await updatePriceListApi(id, input)
      toast.success(`Daftar harga "${updated.title}" berhasil diperbarui.`)
      await refresh()
      return updated
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui daftar harga.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const deletePriceList = async (record: PriceListRecord) => {
    setSaving(true)
    try {
      await deletePriceListApi(record.id)
      toast.success(`Daftar harga "${record.title}" berhasil dihapus.`)
      await refresh()
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus daftar harga.")
      return false
    } finally {
      setSaving(false)
    }
  }

  return {
    priceLists,
    total,
    offset,
    limit,
    statusFilter,
    searchQuery,
    loading,
    saving,
    error,
    kpi,
    setOffset,
    setStatusFilter,
    setSearchQuery,
    clearError: () => setError(null),
    refresh,
    createPriceList,
    updatePriceList,
    deletePriceList,
  }
}

export function usePriceListDetail(priceListId: string) {
  const [priceList, setPriceList] = useState<PriceListRecord | null>(null)
  const [variantMap, setVariantMap] = useState<Record<string, ProductVariantOption>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!priceListId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getPriceListApi(priceListId)
      setPriceList(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail daftar harga.")
    } finally {
      setLoading(false)
    }
  }, [priceListId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    let active = true
    void searchProductVariantsApi("", 50)
      .then((options) => {
        if (!active) return
        setVariantMap((prev) => {
          const next = { ...prev }
          for (const opt of options) {
            next[opt.variant_id] = opt
          }
          return next
        })
      })
      .catch(() => {
        // Non-blocking lookup; table falls back to variant_id if catalog search fails.
      })
    return () => {
      active = false
    }
  }, [])

  const registerVariantOption = useCallback((option: ProductVariantOption) => {
    setVariantMap((prev) => ({ ...prev, [option.variant_id]: option }))
  }, [])

  const updatePriceList = async (input: PriceListMutationInput) => {
    if (!priceList) return null
    setSaving(true)
    try {
      await updatePriceListApi(priceList.id, input)
      const latest = await getPriceListApi(priceList.id)
      setPriceList(latest)
      toast.success(`Informasi "${latest.title}" berhasil disimpan.`)
      return latest
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan informasi daftar harga.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const addVariantPrice = async (
    input: VariantPriceCreateInput,
    variantOption?: ProductVariantOption | null
  ) => {
    if (!priceList) return false
    setSaving(true)
    try {
      await batchPriceListPricesApi(priceList.id, { create: [input] })
      if (variantOption) {
        registerVariantOption(variantOption)
      }
      const latest = await getPriceListApi(priceList.id)
      setPriceList(latest)
      toast.success("Harga varian khusus berhasil ditambahkan.")
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menambahkan harga varian.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const updateVariantPrice = async (input: VariantPriceUpdateInput) => {
    if (!priceList) return false
    setSaving(true)
    try {
      await batchPriceListPricesApi(priceList.id, { update: [input] })
      const latest = await getPriceListApi(priceList.id)
      setPriceList(latest)
      toast.success("Harga varian khusus berhasil diperbarui.")
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui harga varian.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const removeVariantPrice = async (priceId: string) => {
    if (!priceList) return false
    setSaving(true)
    try {
      await batchPriceListPricesApi(priceList.id, { delete: [priceId] })
      const latest = await getPriceListApi(priceList.id)
      setPriceList(latest)
      toast.success("Harga varian khusus berhasil dihapus.")
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus harga varian.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const deletePriceList = async () => {
    if (!priceList) return false
    setSaving(true)
    try {
      await deletePriceListApi(priceList.id)
      toast.success(`Daftar harga "${priceList.title}" berhasil dihapus.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus daftar harga.")
      return false
    } finally {
      setSaving(false)
    }
  }

  return {
    priceList,
    variantMap,
    loading,
    saving,
    error,
    clearError: () => setError(null),
    refresh,
    updatePriceList,
    addVariantPrice,
    updateVariantPrice,
    removeVariantPrice,
    deletePriceList,
  }
}
