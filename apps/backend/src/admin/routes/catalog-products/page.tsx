import { useCallback, useEffect, useMemo, useState } from "react"
import "../../styles/interdispo-admin.css"
import { ProductFilterBar } from "../../components/catalog-products/product-filter-bar"
import { ProductListTable } from "../../components/catalog-products/product-list-table"
import type {
  ProductCategory,
  ProductListItem,
  ProductListStats,
  ProductStatusFilter,
} from "../../components/catalog-products/types"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ConfirmDeleteModal,
  PlusIcon,
} from "../../components/ui"
import { navigateAdmin } from "../../lib/admin-navigation"

function getCategoryIds(product: ProductListItem): string[] {
  const ids = (product.categories || []).map((c) => c.id)
  const metaId = product.metadata?.category_id
  if (typeof metaId === "string" && metaId.trim() && !ids.includes(metaId.trim())) {
    ids.push(metaId.trim())
  }
  return ids
}

export default function CatalogProductsPage() {
  const [products, setProducts] = useState<ProductListItem[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all")
  const [deleteTarget, setDeleteTarget] = useState<ProductListItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch(
          "/admin/products?limit=100&fields=+metadata,+categories,+variants,+variants.prices,+images",
          { credentials: "include" }
        ),
        fetch("/admin/product-categories?limit=100", { credentials: "include" }).catch(
          () => null
        ),
      ])

      const finalProdRes = prodRes.ok
        ? prodRes
        : await fetch("/admin/products?limit=100", { credentials: "include" })
      if (!finalProdRes.ok) {
        throw new Error(`Gagal memuat daftar produk (HTTP ${finalProdRes.status})`)
      }
      const prodJson = (await finalProdRes.json()) as { products?: ProductListItem[] }
      setProducts(Array.isArray(prodJson.products) ? prodJson.products : [])

      if (catRes && catRes.ok) {
        const catJson = (await catRes.json()) as {
          product_categories?: ProductCategory[]
        }
        setCategories(
          Array.isArray(catJson.product_categories) ? catJson.product_categories : []
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal terhubung ke server.")
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const stats: ProductListStats = useMemo(() => {
    let published = 0
    let draft = 0
    let withAkd = 0
    for (const p of products) {
      const st = (p.status || "").toLowerCase()
      if (st === "published") published += 1
      else if (st === "draft") draft += 1
      if (String(p.metadata?.nie_akd_akl || "").trim().length > 0) withAkd += 1
    }
    return { total: products.length, published, draft, withAkd }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (statusFilter !== "all" && (p.status || "").toLowerCase() !== statusFilter) {
        return false
      }
      if (categoryFilter !== "all" && !getCategoryIds(p).includes(categoryFilter)) {
        return false
      }
      if (!q) return true
      const nie = String(p.metadata?.nie_akd_akl || "").toLowerCase()
      const variantMatch = (p.variants || []).some(
        (v) =>
          (v.sku || "").toLowerCase().includes(q) ||
          (v.title || "").toLowerCase().includes(q)
      )
      return (
        p.title.toLowerCase().includes(q) ||
        (p.subtitle || "").toLowerCase().includes(q) ||
        (p.handle || "").toLowerCase().includes(q) ||
        nie.includes(q) ||
        variantMatch
      )
    })
  }, [products, searchQuery, categoryFilter, statusFilter])

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError(null)
    try {
      const res = await fetch(
        `/admin/products/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE", credentials: "include" }
      )
      if (!res.ok) {
        throw new Error(`Gagal menghapus produk (HTTP ${res.status})`)
      }
      setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setNotice(`Produk "${deleteTarget.title}" berhasil dihapus.`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus produk.")
    } finally {
      setDeleting(false)
    }
  }

  const kpiItems = [
    { label: "Total Produk", value: stats.total, accent: "var(--id-heading)" },
    { label: "Aktif (Published)", value: stats.published, accent: "var(--id-teal)" },
    { label: "Draft", value: stats.draft, accent: "var(--id-text-muted)" },
    { label: "Memiliki Izin Edar", value: stats.withAkd, accent: "var(--id-primary)" },
  ]

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        variant="surface"
        title="Semua Produk"
        subtitle="Kelola katalog produk, harga Rupiah, SKU gudang, dan kelengkapan nomor izin edar Kemenkes RI."
        actions={
          <button
            type="button"
            onClick={() => navigateAdmin("/app/catalog-products/new")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-opacity hover:opacity-95 shrink-0 cursor-pointer"
            style={{
              backgroundColor: "var(--id-primary)",
              color: "var(--id-on-primary)",
            }}
          >
            <PlusIcon className="w-4 h-4" />
            Tambah Produk
          </button>
        }
      />

      <AdminKpiStrip items={kpiItems} loading={loading} accentValue />

      {notice ? (
        <AdminFeedbackBanner
          type="success"
          message={notice}
          onClose={() => setNotice(null)}
        />
      ) : null}

      {error ? (
        <AdminFeedbackBanner
          type="error"
          message={error}
          actionLabel="Coba Lagi"
          onAction={() => void loadData()}
        />
      ) : null}

      <ProductFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        categories={categories}
        onRefresh={() => void loadData()}
      />

      <ProductListTable
        products={filteredProducts}
        totalCount={products.length}
        loading={loading}
        onDelete={setDeleteTarget}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Hapus Produk?"
        confirmLabel="Ya, Hapus Produk"
        description={
          deleteTarget ? (
            <>
              Anda yakin ingin menghapus{" "}
              <strong style={{ color: "var(--id-text)" }}>
                {deleteTarget.title}
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </>
          ) : null
        }
      />
    </div>
  )
}
