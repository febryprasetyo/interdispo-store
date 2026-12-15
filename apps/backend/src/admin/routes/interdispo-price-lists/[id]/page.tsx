import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { PriceListDetailSections } from "../../../components/price-lists/PriceListDetailSections"
import {
  AddEditVariantPriceModal,
  DeletePriceListModal,
} from "../../../components/price-lists/PriceListModals"
import {
  formatPriceListPeriod,
  getPriceListStatusMeta,
  getPriceListTypeLabel,
  type PriceListPriceRecord,
  type ProductVariantOption,
  type VariantPriceCreateInput,
  type VariantPriceUpdateInput,
} from "../../../components/price-lists/types"
import { usePriceListDetail } from "../../../components/price-lists/use-price-lists"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  ArrowLeft,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  CubeSolid,
  Plus,
  Tag,
  Trash,
} from "../../../components/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import "../../../styles/interdispo-admin.css"

function PriceListDetailContent({ priceListId }: { priceListId: string }) {
  const {
    priceList,
    variantMap,
    loading,
    saving,
    error,
    clearError,
    updatePriceList,
    addVariantPrice,
    updateVariantPrice,
    removeVariantPrice,
    deletePriceList,
  } = usePriceListDetail(priceListId)

  const [priceModalOpen, setPriceModalOpen] = useState(false)
  const [editingPrice, setEditingPrice] = useState<PriceListPriceRecord | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const prices = useMemo(
    () => (Array.isArray(priceList?.prices) ? priceList.prices : []),
    [priceList]
  )

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const statusMeta = getPriceListStatusMeta(priceList?.status)
    const uniqueVariants = new Set(prices.map((p) => p.variant_id)).size
    return [
      {
        label: "Status",
        value: statusMeta.label,
        sub: formatPriceListPeriod(priceList?.starts_at, priceList?.ends_at),
        icon:
          priceList?.status === "active" ? (
            <CheckCircleSolid className="w-4 h-4" />
          ) : (
            <ClockSolid className="w-4 h-4" />
          ),
      },
      {
        label: "Tipe Harga",
        value: getPriceListTypeLabel(priceList?.type),
        sub: priceList?.type === "override" ? "Mengganti harga dasar" : "Harga promo/diskon",
        icon: <Tag className="w-4 h-4" />,
      },
      {
        label: "Total Harga Khusus",
        value: prices.length,
        sub: "Aturan harga terdaftar",
        icon: <CreditCard className="w-4 h-4" />,
      },
      {
        label: "Varian Tercakup",
        value: uniqueVariants,
        sub: "Varian produk unik",
        icon: <CubeSolid className="w-4 h-4" />,
      },
    ]
  }, [priceList, prices])

  const closePriceModal = () => {
    setPriceModalOpen(false)
    setEditingPrice(null)
  }

  const handleCreatePrice = async (
    input: VariantPriceCreateInput,
    selectedVariant: ProductVariantOption | null
  ) => {
    if (await addVariantPrice(input, selectedVariant)) closePriceModal()
  }

  const handleUpdatePrice = async (input: VariantPriceUpdateInput) => {
    if (await updateVariantPrice(input)) closePriceModal()
  }

  const handleConfirmDelete = async () => {
    if (await deletePriceList()) {
      setDeleteOpen(false)
      navigateAdmin("/app/interdispo-price-lists")
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={priceList ? priceList.title : "Detail Daftar Harga"}
        subtitle={
          priceList
            ? priceList.description || `ID Daftar Harga: ${priceList.id}`
            : "Memuat informasi daftar harga..."
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="transparent"
              size="small"
              onClick={() => navigateAdmin("/app/interdispo-price-lists")}
            >
              <ArrowLeft className="w-4 h-4" />
              Daftar Harga
            </Button>
            {priceList ? (
              <>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={saving}
                  onClick={() => {
                    setEditingPrice(null)
                    setPriceModalOpen(true)
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Tambah Harga Varian
                </Button>
                <AdminActionMenu
                  ariaLabel="Aksi daftar harga"
                  groups={[
                    {
                      actions: [
                        {
                          label: "Buka Tampilan Lanjutan",
                          icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                          onClick: () =>
                            navigateAdmin(`/app/price-lists/${encodeURIComponent(priceList.id)}`),
                        },
                      ],
                    },
                    {
                      actions: [
                        {
                          label: "Hapus Daftar Harga",
                          icon: <Trash className="w-4 h-4" />,
                          danger: true,
                          onClick: () => setDeleteOpen(true),
                        },
                      ],
                    },
                  ]}
                />
              </>
            ) : null}
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={clearError} />
      ) : null}

      {loading && !priceList ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="65%" />
          <AdminSkeleton height={16} width="50%" />
        </div>
      ) : priceList ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <PriceListDetailSections
            priceList={priceList}
            variantMap={variantMap}
            saving={saving}
            onOpenAddPrice={() => {
              setEditingPrice(null)
              setPriceModalOpen(true)
            }}
            onEditPrice={(price) => {
              setEditingPrice(price)
              setPriceModalOpen(true)
            }}
            onRemovePrice={(price) => void removeVariantPrice(price.id)}
            onUpdatePriceList={async (input) => {
              await updatePriceList(input)
            }}
          />
        </>
      ) : null}

      {priceList ? (
        <>
          <AddEditVariantPriceModal
            open={priceModalOpen}
            editingPrice={editingPrice}
            editingVariantInfo={editingPrice ? variantMap[editingPrice.variant_id] ?? null : null}
            saving={saving}
            onClose={closePriceModal}
            onCreate={handleCreatePrice}
            onUpdate={handleUpdatePrice}
          />
          <DeletePriceListModal
            open={deleteOpen}
            priceList={priceList}
            saving={saving}
            onClose={() => setDeleteOpen(false)}
            onConfirm={handleConfirmDelete}
          />
        </>
      ) : null}
    </div>
  )
}

export default function InterdispoPriceListDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean).pop() ?? ""
      : ""

  return (
    <RoutePermissionGuard requiredPermission="module.promotions">
      <PriceListDetailContent priceListId={params.id || fallbackId} />
    </RoutePermissionGuard>
  )
}
