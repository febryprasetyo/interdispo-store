import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import type {
  AdminProduct,
  FeedbackState,
  OptionDeleteTarget,
  OptionFormPayload,
  ProductOptionsStats,
  ProductStatusFilter,
} from "./types"

const PAGE_SIZE = 20

const PRODUCTS_ENDPOINT =
  "/admin/products?limit=100&fields=id,title,handle,status,metadata,*options,*options.values,*variants,*variants.prices"
const PRODUCTS_FALLBACK_ENDPOINT = "/admin/products?limit=100"

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string; error?: string }
    return body.message || body.error || `${fallback} (${res.status})`
  } catch {
    return `${fallback} (${res.status})`
  }
}

export function useProductOptions() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all")
  const [pageIndex, setPageIndex] = useState(0)

  const [managedProductId, setManagedProductId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<OptionDeleteTarget | null>(null)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await rbacFetch(PRODUCTS_ENDPOINT)
      if (!res.ok) {
        const fallbackRes = await rbacFetch(PRODUCTS_FALLBACK_ENDPOINT)
        if (!fallbackRes.ok) {
          throw new Error(
            await extractErrorMessage(fallbackRes, "Gagal memuat katalog produk")
          )
        }
        const fallbackJson = (await fallbackRes.json()) as { products?: AdminProduct[] }
        setProducts(Array.isArray(fallbackJson.products) ? fallbackJson.products : [])
      } else {
        const json = (await res.json()) as { products?: AdminProduct[] }
        setProducts(Array.isArray(json.products) ? json.products : [])
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal memuat data produk. Silakan coba lagi.",
      })
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProducts()
  }, [loadProducts])

  const stats: ProductOptionsStats = useMemo(() => {
    let totalVariants = 0
    let missingSku = 0
    const uniqueOptionTitles = new Set<string>()
    for (const p of products) {
      const variants = p.variants ?? []
      totalVariants += variants.length
      for (const v of variants) {
        if (!v.sku || !v.sku.trim()) missingSku += 1
      }
      for (const opt of p.options ?? []) {
        if (opt.title) uniqueOptionTitles.add(opt.title.trim())
      }
    }
    return {
      totalProducts: products.length,
      totalVariants,
      uniqueOptions: uniqueOptionTitles.size,
      missingSku,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (statusFilter !== "all" && (p.status || "").toLowerCase() !== statusFilter) {
        return false
      }
      if (!q) return true
      const nie = String(p.metadata?.nie_akd_akl || "").toLowerCase()
      const variantMatch = (p.variants ?? []).some(
        (v) =>
          (v.sku || "").toLowerCase().includes(q) ||
          (v.title || "").toLowerCase().includes(q)
      )
      const optionMatch = (p.options ?? []).some(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          (o.values ?? []).some((val) => (val.value || "").toLowerCase().includes(q))
      )
      return (
        p.title.toLowerCase().includes(q) ||
        (p.handle || "").toLowerCase().includes(q) ||
        nie.includes(q) ||
        variantMatch ||
        optionMatch
      )
    })
  }, [products, searchQuery, statusFilter])

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const paginatedProducts = useMemo(() => {
    const start = safePageIndex * PAGE_SIZE
    return filteredProducts.slice(start, start + PAGE_SIZE)
  }, [filteredProducts, safePageIndex])

  const handleSearchChange = useCallback((next: string) => {
    setSearchQuery(next)
    setPageIndex(0)
  }, [])

  const handleStatusChange = useCallback((next: ProductStatusFilter) => {
    setStatusFilter(next)
    setPageIndex(0)
  }, [])

  const managedProduct = useMemo(
    () => products.find((p) => p.id === managedProductId) ?? null,
    [products, managedProductId]
  )

  const createOption = useCallback(
    async (productId: string, payload: OptionFormPayload): Promise<boolean> => {
      setSaving(true)
      setFeedback(null)
      try {
        const res = await rbacFetch(
          `/admin/products/${encodeURIComponent(productId)}/options`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        )
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Gagal menambahkan opsi produk"))
        }
        setFeedback({
          type: "success",
          message: `Opsi "${payload.title}" berhasil ditambahkan.`,
        })
        await loadProducts()
        return true
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error ? err.message : "Gagal menambahkan opsi produk.",
        })
        return false
      } finally {
        setSaving(false)
      }
    },
    [loadProducts]
  )

  const updateOption = useCallback(
    async (
      productId: string,
      optionId: string,
      payload: OptionFormPayload
    ): Promise<boolean> => {
      setSaving(true)
      setFeedback(null)
      try {
        const res = await rbacFetch(
          `/admin/products/${encodeURIComponent(productId)}/options/${encodeURIComponent(optionId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        )
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Gagal memperbarui opsi produk"))
        }
        setFeedback({
          type: "success",
          message: `Opsi "${payload.title}" berhasil diperbarui.`,
        })
        await loadProducts()
        return true
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error ? err.message : "Gagal memperbarui opsi produk.",
        })
        return false
      } finally {
        setSaving(false)
      }
    },
    [loadProducts]
  )

  const confirmDeleteOption = useCallback(async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setFeedback(null)
    try {
      const { product, option } = deleteTarget
      const res = await rbacFetch(
        `/admin/products/${encodeURIComponent(product.id)}/options/${encodeURIComponent(option.id)}`,
        { method: "DELETE" }
      )
      if (!res.ok) {
        throw new Error(await extractErrorMessage(res, "Gagal menghapus opsi produk"))
      }
      setDeleteTarget(null)
      setFeedback({
        type: "success",
        message: `Opsi "${option.title}" berhasil dihapus dari ${product.title}.`,
      })
      await loadProducts()
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal menghapus opsi produk.",
      })
    } finally {
      setDeleting(false)
    }
  }, [deleteTarget, loadProducts])

  return {
    products,
    paginatedProducts,
    totalFiltered: filteredProducts.length,
    pageSize: PAGE_SIZE,
    pageIndex: safePageIndex,
    pageCount,
    setPageIndex,
    loading,
    saving,
    deleting,
    feedback,
    clearFeedback: () => setFeedback(null),
    searchQuery,
    statusFilter,
    handleSearchChange,
    handleStatusChange,
    stats,
    loadProducts,
    managedProduct,
    openManageModal: (product: AdminProduct) => setManagedProductId(product.id),
    closeManageModal: () => setManagedProductId(null),
    deleteTarget,
    requestDeleteOption: (target: OptionDeleteTarget) => setDeleteTarget(target),
    closeDeleteModal: () => setDeleteTarget(null),
    createOption,
    updateOption,
    confirmDeleteOption,
  }
}
