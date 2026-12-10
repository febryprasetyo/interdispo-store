import { Button } from "@medusajs/ui"
import { useMemo } from "react"
import { ProductOptionModals } from "../../components/product-options/ProductOptionModals"
import { ProductOptionsPanel } from "../../components/product-options/ProductOptionsPanel"
import { useProductOptions } from "../../components/product-options/use-product-options"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  ArrowUpRightOnBox,
  CubeSolid,
  ExclamationCircleSolid,
  ListCheckbox,
  Tag,
} from "../../components/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import "../../styles/interdispo-admin.css"

function ProductOptionsContent() {
  const {
    paginatedProducts,
    totalFiltered,
    pageSize,
    pageIndex,
    pageCount,
    setPageIndex,
    loading,
    saving,
    deleting,
    feedback,
    clearFeedback,
    searchQuery,
    statusFilter,
    handleSearchChange,
    handleStatusChange,
    stats,
    loadProducts,
    managedProduct,
    openManageModal,
    closeManageModal,
    deleteTarget,
    requestDeleteOption,
    closeDeleteModal,
    createOption,
    updateOption,
    confirmDeleteOption,
  } = useProductOptions()

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        id: "total-products",
        label: "Total Produk Medis",
        value: stats.totalProducts,
        sub: "Tersinkron dari katalog produk",
        icon: <CubeSolid className="h-4 w-4" />,
      },
      {
        id: "total-variants",
        label: "Total Varian / SKU",
        value: stats.totalVariants,
        sub: "Kombinasi ukuran & kemasan aktif",
        icon: <ListCheckbox className="h-4 w-4" />,
      },
      {
        id: "unique-options",
        label: "Jenis Opsi",
        value: stats.uniqueOptions,
        sub: "Contoh: Ukuran, Kemasan, Volume",
        icon: <Tag className="h-4 w-4" />,
      },
      {
        id: "missing-sku",
        label: "Varian Tanpa SKU",
        value: stats.missingSku,
        sub:
          stats.missingSku > 0
            ? "Perlu dilengkapi untuk audit stok"
            : "Seluruh SKU telah terisi lengkap",
        icon: <ExclamationCircleSolid className="h-4 w-4" />,
      },
    ],
    [stats]
  )

  return (
    <div className="flex w-full flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Varian & Opsi Produk"
        subtitle="Ringkasan dan pengelolaan opsi kemasan, ukuran, SKU, serta rentang harga dari katalog produk medis."
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="small"
              isLoading={loading}
              onClick={() => void loadProducts()}
            >
              <ArrowPath className="h-4 w-4" />
              Muat Ulang
            </Button>
            <Button
              type="button"
              variant="primary"
              size="small"
              onClick={() => navigateAdmin("/app/catalog-products")}
            >
              <span>Kelola Semua Produk</span>
              <ArrowUpRightOnBox className="h-4 w-4" />
            </Button>
          </>
        }
      />

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={clearFeedback}
        />
      ) : null}

      <AdminKpiStrip items={kpiItems} loading={loading && stats.totalProducts === 0} columns={4} />

      <ProductOptionsPanel
        rows={paginatedProducts}
        total={totalFiltered}
        pageSize={pageSize}
        pageIndex={pageIndex}
        pageCount={pageCount}
        loading={loading}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onPageChange={setPageIndex}
        onManageOptions={openManageModal}
      />

      <ProductOptionModals
        product={managedProduct}
        saving={saving}
        deleting={deleting}
        deleteTarget={deleteTarget}
        onCloseManage={closeManageModal}
        onCreateOption={createOption}
        onUpdateOption={updateOption}
        onRequestDelete={requestDeleteOption}
        onCloseDelete={closeDeleteModal}
        onConfirmDelete={confirmDeleteOption}
      />
    </div>
  )
}

export default function ProductOptionsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.products">
      <ProductOptionsContent />
    </RoutePermissionGuard>
  )
}
