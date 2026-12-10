import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { DeleteCategoryModal } from "../../../components/categories/CategoryCollectionModals"
import {
  CategoryInfoFormPanel,
  CategoryProductsPanel,
} from "../../../components/categories/CategoryDetailSections"
import {
  formatCategoryCount,
  getCategoryStatusMeta,
  getCategoryVisibilityMeta,
} from "../../../components/categories/types"
import { useCategoryDetail } from "../../../components/categories/use-categories"
import { CategorySeoCard } from "../../../components/category-style/category-seo-card"
import { CategoryStyleCard } from "../../../components/category-style/category-style-card"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatusBadge,
  ArrowLeft,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  CubeSolid,
  GlobeEurope,
  Tag,
  Trash,
} from "../../../components/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import "../../../styles/interdispo-admin.css"

function CategoryDetailContent({ categoryId }: { categoryId: string }) {
  const detail = useCategoryDetail(categoryId)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { category } = detail
  const statusMeta = category ? getCategoryStatusMeta(category) : null
  const visibilityMeta = category ? getCategoryVisibilityMeta(category) : null

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    if (!category || !statusMeta || !visibilityMeta) return []
    const productCount = Array.isArray(category.products)
      ? category.products.length
      : detail.productsTotal
    const childrenCount = Array.isArray(category.category_children)
      ? category.category_children.length
      : 0
    return [
      { label: "Status", value: statusMeta.label, sub: category.is_active === false ? "Nonaktif di katalog" : "Aktif di katalog", icon: <CheckCircleSolid className="w-4 h-4" /> },
      { label: "Visibilitas", value: visibilityMeta.label, sub: category.is_internal ? "Khusus internal admin" : "Tampil di storefront", icon: <GlobeEurope className="w-4 h-4" /> },
      { label: "Jumlah Produk", value: formatCategoryCount(productCount), sub: "Produk terhubung", icon: <CubeSolid className="w-4 h-4" /> },
      { label: "Sub-Kategori", value: formatCategoryCount(childrenCount), sub: "Kategori turunan langsung", icon: <Tag className="w-4 h-4" /> },
    ]
  }, [category, statusMeta, visibilityMeta, detail.productsTotal])

  const actionGroups = useMemo<AdminActionMenuGroup[]>(() => {
    if (!category) return []
    return [
      {
        actions: [
          {
            label: "Buka Tampilan Lanjutan",
            icon: <ArrowUpRightOnBox className="w-4 h-4" />,
            onClick: () => navigateAdmin(`/app/categories/${encodeURIComponent(category.id)}`),
          },
        ],
      },
      {
        actions: [
          {
            label: "Hapus Kategori",
            icon: <Trash className="w-4 h-4" />,
            danger: true,
            onClick: () => setDeleteOpen(true),
          },
        ],
      },
    ]
  }, [category])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={category ? category.name : "Detail Kategori"}
        subtitle={category ? `/${category.handle}` : "Memuat informasi kategori produk..."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="transparent" size="small" onClick={() => navigateAdmin("/app/interdispo-categories")}>
              <ArrowLeft className="w-4 h-4" />
              Kategori & Koleksi
            </Button>
            {statusMeta ? <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} /> : null}
            {visibilityMeta ? <AdminStatusBadge tone={visibilityMeta.tone} label={visibilityMeta.label} /> : null}
            {category ? (
              <AdminActionMenu ariaLabel={`Aksi kategori ${category.name}`} groups={actionGroups} />
            ) : null}
          </div>
        }
      />

      {detail.loadError ? (
        <AdminFeedbackBanner type="error" message={detail.loadError} onClose={() => detail.setLoadError(null)} />
      ) : null}

      {detail.loading && !category ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="40%" />
          <AdminSkeleton height={16} width="70%" />
          <AdminSkeleton height={16} width="55%" />
        </div>
      ) : category ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2 flex flex-col gap-5">
              <CategoryProductsPanel
                products={detail.products}
                total={detail.productsTotal}
                offset={detail.productsOffset}
                limit={detail.productsLimit}
                loading={detail.productsLoading}
                searchQuery={detail.searchQuery}
                onSearchChange={detail.setSearchQuery}
                onOffsetChange={detail.setProductsOffset}
              />
              <CategorySeoCard category={category} />
            </div>

            <div className="flex flex-col gap-5">
              <CategoryInfoFormPanel
                category={category}
                saving={detail.saving}
                onSave={detail.saveInfo}
              />
              <CategoryStyleCard category={category} />
            </div>
          </div>
        </>
      ) : null}

      <DeleteCategoryModal
        open={deleteOpen}
        category={category}
        loading={detail.saving}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          const ok = await detail.deleteCurrent()
          if (ok) setDeleteOpen(false)
        }}
      />
    </div>
  )
}

export default function InterdispoCategoryDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean).pop() ?? ""
      : ""
  const categoryId = params.id || fallbackId

  return (
    <RoutePermissionGuard requiredPermission="module.products">
      <CategoryDetailContent categoryId={categoryId} />
    </RoutePermissionGuard>
  )
}
