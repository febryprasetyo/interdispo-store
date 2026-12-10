import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button } from "@medusajs/ui"
import { type ComponentType, useMemo, useState } from "react"
import {
  CategoryFormModal,
  CollectionFormModal,
  DeleteCategoryModal,
  DeleteCollectionModal,
} from "../../components/categories/CategoryCollectionModals"
import { CategoryListPanel } from "../../components/categories/CategoryListPanel"
import { CollectionListPanel } from "../../components/categories/CollectionListPanel"
import {
  formatCategoryCount,
  type ProductCategoryRecord,
  type ProductCollectionRecord,
} from "../../components/categories/types"
import { useCategoriesAndCollections } from "../../components/categories/use-categories"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSegmentedControl,
  ArchiveBox,
  ArrowPath,
  CheckCircleSolid,
  CubeSolid,
  Plus,
  Tag,
} from "../../components/ui"
import "../../styles/interdispo-admin.css"

type CatalogGroupTab = "categories" | "collections"

export const config = defineRouteConfig({
  label: "Kategori & Koleksi",
  icon: Tag as ComponentType,
})

function InterdispoCategoriesContent() {
  const state = useCategoriesAndCollections()
  const [activeTab, setActiveTab] = useState<CatalogGroupTab>("categories")

  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ProductCategoryRecord | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<ProductCategoryRecord | null>(null)

  const [collectionModalOpen, setCollectionModalOpen] = useState(false)
  const [editingCollection, setEditingCollection] = useState<ProductCollectionRecord | null>(null)
  const [deletingCollection, setDeletingCollection] = useState<ProductCollectionRecord | null>(null)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      { label: "Total Kategori", value: formatCategoryCount(state.kpis.totalCategories), sub: "Hierarki kategori katalog", icon: <Tag className="w-4 h-4" /> },
      { label: "Kategori Aktif", value: formatCategoryCount(state.kpis.activeCategories), sub: "Tersedia untuk penandaan produk", icon: <CheckCircleSolid className="w-4 h-4" /> },
      { label: "Total Koleksi", value: formatCategoryCount(state.kpis.totalCollections), sub: "Kelompok kurasi & promo", icon: <ArchiveBox className="w-4 h-4" /> },
      { label: "Produk Terkategorisasi", value: formatCategoryCount(state.kpis.categorizedProducts), sub: "Produk unik dalam kategori", icon: <CubeSolid className="w-4 h-4" /> },
    ],
    [state.kpis]
  )

  const tabOptions = useMemo(
    () => [
      { value: "categories" as const, label: `Kategori Produk (${state.categories.length})` },
      { value: "collections" as const, label: `Koleksi Produk (${state.collections.length})` },
    ],
    [state.categories.length, state.collections.length]
  )

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Kategori & Koleksi"
        subtitle="Kelola struktur kategori alat kesehatan, koleksi kurasi produk, serta pengaturan tampilan storefront."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="small" isLoading={state.loading} onClick={() => void state.reload()}>
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            <Button
              variant="primary"
              size="small"
              onClick={() => {
                if (activeTab === "categories") {
                  setEditingCategory(null)
                  setCategoryModalOpen(true)
                } else {
                  setEditingCollection(null)
                  setCollectionModalOpen(true)
                }
              }}
            >
              <Plus className="w-4 h-4" />
              {activeTab === "categories" ? "Tambah Kategori" : "Tambah Koleksi"}
            </Button>
          </div>
        }
      />

      {state.error ? (
        <AdminFeedbackBanner type="error" message={state.error} onClose={() => state.setError(null)} />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={state.loading && state.categories.length === 0 && state.collections.length === 0}
        columns={4}
      />

      <div className="flex items-center justify-between">
        <AdminSegmentedControl<CatalogGroupTab>
          label="Tampilan kategori dan koleksi produk"
          value={activeTab}
          options={tabOptions}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === "categories" ? (
        <CategoryListPanel
          categories={state.paginatedCategories}
          total={state.categoryTotal}
          offset={state.categoryOffset}
          limit={state.categoryLimit}
          loading={state.loading}
          segment={state.categorySegment}
          searchQuery={state.categorySearch}
          onSearchChange={state.setCategorySearch}
          onSegmentChange={state.setCategorySegment}
          onOffsetChange={state.setCategoryOffset}
          onEditCategory={(cat) => { setEditingCategory(cat); setCategoryModalOpen(true) }}
          onDeleteCategory={setDeletingCategory}
        />
      ) : (
        <CollectionListPanel
          collections={state.paginatedCollections}
          total={state.collectionTotal}
          offset={state.collectionOffset}
          limit={state.collectionLimit}
          loading={state.loading}
          searchQuery={state.collectionSearch}
          onSearchChange={state.setCollectionSearch}
          onOffsetChange={state.setCollectionOffset}
          onEditCollection={(col) => { setEditingCollection(col); setCollectionModalOpen(true) }}
          onDeleteCollection={setDeletingCollection}
        />
      )}

      <CategoryFormModal
        open={categoryModalOpen}
        category={editingCategory}
        allCategories={state.categories}
        saving={state.submitting}
        onClose={() => { setCategoryModalOpen(false); setEditingCategory(null) }}
        onSubmit={async (payload) => {
          const ok = await state.saveCategory(editingCategory?.id ?? null, payload)
          if (ok) { setCategoryModalOpen(false); setEditingCategory(null) }
        }}
      />
      <CollectionFormModal
        open={collectionModalOpen}
        collection={editingCollection}
        saving={state.submitting}
        onClose={() => { setCollectionModalOpen(false); setEditingCollection(null) }}
        onSubmit={async (payload) => {
          const ok = await state.saveCollection(editingCollection?.id ?? null, payload)
          if (ok) { setCollectionModalOpen(false); setEditingCollection(null) }
        }}
      />
      <DeleteCategoryModal
        open={Boolean(deletingCategory)}
        category={deletingCategory}
        loading={state.submitting}
        onClose={() => setDeletingCategory(null)}
        onConfirm={async () => {
          if (!deletingCategory) return
          const ok = await state.removeCategory(deletingCategory.id)
          if (ok) setDeletingCategory(null)
        }}
      />
      <DeleteCollectionModal
        open={Boolean(deletingCollection)}
        collection={deletingCollection}
        loading={state.submitting}
        onClose={() => setDeletingCollection(null)}
        onConfirm={async () => {
          if (!deletingCollection) return
          const ok = await state.removeCollection(deletingCollection.id)
          if (ok) setDeletingCollection(null)
        }}
      />
    </div>
  )
}

export default function InterdispoCategoriesPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.products">
      <InterdispoCategoriesContent />
    </RoutePermissionGuard>
  )
}
