import { Button, Copy, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  type AdminSegmentedOption,
  PencilSquare,
  Plus,
  Tag,
  Trash,
} from "../ui"
import {
  formatQuantityRange,
  fromDateTimeLocalInput,
  toDateTimeLocalInput,
  type PriceListMutationInput,
  type PriceListPriceRecord,
  type PriceListRecord,
  type PriceListStatus,
  type PriceListType,
  type ProductVariantOption,
} from "./types"

export interface PriceListDetailSectionsProps {
  priceList: PriceListRecord
  variantMap: Record<string, ProductVariantOption>
  saving: boolean
  onOpenAddPrice: () => void
  onEditPrice: (price: PriceListPriceRecord) => void
  onRemovePrice: (price: PriceListPriceRecord) => void
  onUpdatePriceList: (input: PriceListMutationInput) => Promise<void>
}

const TYPE_OPTIONS: AdminSegmentedOption<PriceListType>[] = [
  { value: "sale", label: "Harga Diskon" },
  { value: "override", label: "Harga Override" },
]

const STATUS_OPTIONS: AdminSegmentedOption<PriceListStatus>[] = [
  { value: "active", label: "Aktif" },
  { value: "draft", label: "Draft" },
]

function formatPriceAmount(amount: number, currencyCode?: string | null): string {
  const code = (currencyCode || "idr").toLowerCase()
  if (code === "idr") {
    return formatRupiah(amount)
  }
  return `${code.toUpperCase()} ${new Intl.NumberFormat("id-ID").format(amount)}`
}

export function PriceListDetailSections({
  priceList,
  variantMap,
  saving,
  onOpenAddPrice,
  onEditPrice,
  onRemovePrice,
  onUpdatePriceList,
}: PriceListDetailSectionsProps) {
  const [priceSearch, setPriceSearch] = useState("")

  const [editTitle, setEditTitle] = useState(priceList.title)
  const [editDescription, setEditDescription] = useState(priceList.description ?? "")
  const [editType, setEditType] = useState<PriceListType>(priceList.type ?? "sale")
  const [editStatus, setEditStatus] = useState<PriceListStatus>(
    priceList.status ?? "draft"
  )
  const [editStartsAt, setEditStartsAt] = useState(
    toDateTimeLocalInput(priceList.starts_at)
  )
  const [editEndsAt, setEditEndsAt] = useState(toDateTimeLocalInput(priceList.ends_at))
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setEditTitle(priceList.title)
    setEditDescription(priceList.description ?? "")
    setEditType(priceList.type ?? "sale")
    setEditStatus(priceList.status ?? "draft")
    setEditStartsAt(toDateTimeLocalInput(priceList.starts_at))
    setEditEndsAt(toDateTimeLocalInput(priceList.ends_at))
    setFormError(null)
  }, [priceList])

  const prices = useMemo(
    () => (Array.isArray(priceList.prices) ? priceList.prices : []),
    [priceList.prices]
  )

  const filteredPrices = useMemo(() => {
    const q = priceSearch.trim().toLowerCase()
    if (!q) return prices
    return prices.filter((row) => {
      const info = variantMap[row.variant_id]
      const hay = [
        row.variant_id,
        row.currency_code,
        String(row.amount),
        info?.product_title ?? "",
        info?.variant_title ?? "",
        info?.sku ?? "",
      ]
        .join(" ")
        .toLowerCase()
      return hay.includes(q)
    })
  }, [prices, priceSearch, variantMap])

  const isDirty =
    editTitle.trim() !== priceList.title ||
    editDescription.trim() !== (priceList.description ?? "") ||
    editType !== (priceList.type ?? "sale") ||
    editStatus !== (priceList.status ?? "draft") ||
    editStartsAt !== toDateTimeLocalInput(priceList.starts_at) ||
    editEndsAt !== toDateTimeLocalInput(priceList.ends_at)

  const handleSaveInfo = async () => {
    const trimmedTitle = editTitle.trim()
    if (!trimmedTitle) {
      setFormError("Judul daftar harga tidak boleh kosong.")
      return
    }
    const isoStart = fromDateTimeLocalInput(editStartsAt)
    const isoEnd = fromDateTimeLocalInput(editEndsAt)
    if (isoStart && isoEnd && new Date(isoEnd) < new Date(isoStart)) {
      setFormError("Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.")
      return
    }
    setFormError(null)
    await onUpdatePriceList({
      title: trimmedTitle,
      description: editDescription.trim() || trimmedTitle,
      type: editType,
      status: editStatus,
      starts_at: isoStart,
      ends_at: isoEnd,
    })
  }

  const priceColumns: AdminDataColumn<PriceListPriceRecord>[] = [
    {
      key: "variant",
      header: "Produk & Varian",
      render: (row) => {
        const info = variantMap[row.variant_id]
        return (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-ui-fg-base truncate">
              {info ? info.product_title : "Varian Produk"}
            </span>
            <span className="text-xs text-ui-fg-subtle truncate">
              {info
                ? `${info.variant_title}${info.sku ? ` • SKU ${info.sku}` : ""}`
                : row.variant_id}
            </span>
          </div>
        )
      },
    },
    {
      key: "amount",
      header: "Harga Khusus",
      align: "right",
      render: (row) => (
        <span className="text-sm font-semibold text-ui-fg-base tabular-nums">
          {formatPriceAmount(row.amount, row.currency_code)}
        </span>
      ),
    },
    {
      key: "qty",
      header: "Rentang Jumlah",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">
          {formatQuantityRange(row.min_quantity, row.max_quantity)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      width: 56,
      align: "right",
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <AdminActionMenu
            ariaLabel={`Aksi harga varian ${row.variant_id}`}
            groups={[
              {
                actions: [
                  {
                    label: "Ubah Harga",
                    icon: <PencilSquare className="w-4 h-4" />,
                    disabled: saving,
                    onClick: () => onEditPrice(row),
                  },
                ],
              },
              {
                actions: [
                  {
                    label: "Hapus Harga Varian",
                    icon: <Trash className="w-4 h-4" />,
                    danger: true,
                    disabled: saving,
                    onClick: () => onRemovePrice(row),
                  },
                ],
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2">
        <AdminPanel
          title="Daftar Harga Varian Khusus"
          description="Atur nominal harga khusus per varian produk beserta syarat minimum dan maksimum jumlah pembelian."
          padding="flush"
          actions={
            <Button
              variant="primary"
              size="small"
              disabled={saving}
              onClick={onOpenAddPrice}
            >
              <Plus className="w-4 h-4" />
              Tambah Harga Varian
            </Button>
          }
        >
          <AdminFilterToolbar
            search={{
              value: priceSearch,
              onChange: setPriceSearch,
              placeholder: "Cari nama produk, varian, SKU, atau ID varian...",
            }}
          />

          <AdminDataTable
            columns={priceColumns}
            rows={filteredPrices}
            getRowId={(row) => row.id}
            empty={
              <AdminEmptyState
                icon={<Tag className="w-5 h-5" />}
                title={
                  priceSearch.trim()
                    ? "Harga varian tidak ditemukan"
                    : "Belum ada harga varian khusus"
                }
                description={
                  priceSearch.trim()
                    ? "Ubah kata kunci pencarian untuk melihat harga varian lainnya."
                    : "Tambahkan varian produk dan tentukan harga khususnya pada daftar harga ini."
                }
                action={
                  !priceSearch.trim() ? (
                    <Button
                      variant="secondary"
                      size="small"
                      disabled={saving}
                      onClick={onOpenAddPrice}
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Harga Varian
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </AdminPanel>
      </div>

      <div className="flex flex-col gap-5">
        <AdminPanel
          title="Informasi & Edit Daftar Harga"
          description="Perbarui judul, tipe, status aktif, dan masa berlaku daftar harga."
          bodyClassName="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-pl-title" size="small" weight="plus">
              Judul Daftar Harga <span className="text-[var(--id-danger)]">*</span>
            </Label>
            <Input
              id="detail-pl-title"
              size="small"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-pl-desc" size="small" weight="plus">
              Deskripsi
            </Label>
            <Textarea
              id="detail-pl-desc"
              rows={3}
              placeholder="Catatan tujuan atau segmen penerima daftar harga..."
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label size="small" weight="plus">
              Tipe Harga
            </Label>
            <AdminSegmentedControl<PriceListType>
              label="Tipe daftar harga"
              value={editType}
              onChange={setEditType}
              options={TYPE_OPTIONS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label size="small" weight="plus">
              Status
            </Label>
            <AdminSegmentedControl<PriceListStatus>
              label="Status daftar harga"
              value={editStatus}
              onChange={setEditStatus}
              options={STATUS_OPTIONS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-pl-start" size="small" weight="plus">
              Mulai Berlaku
            </Label>
            <Input
              id="detail-pl-start"
              type="datetime-local"
              size="small"
              value={editStartsAt}
              onChange={(e) => setEditStartsAt(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-pl-end" size="small" weight="plus">
              Berakhir Pada
            </Label>
            <Input
              id="detail-pl-end"
              type="datetime-local"
              size="small"
              value={editEndsAt}
              onChange={(e) => setEditEndsAt(e.target.value)}
              disabled={saving}
            />
          </div>

          {formError ? (
            <span className="text-xs text-[var(--id-danger)]">{formError}</span>
          ) : null}

          <div className="flex justify-end">
            <Button
              variant="primary"
              size="small"
              isLoading={saving}
              disabled={!isDirty}
              onClick={() => void handleSaveInfo()}
            >
              Simpan Perubahan
            </Button>
          </div>

          <div className="border-t border-ui-border-base pt-3 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">ID Daftar Harga</span>
              <div className="flex items-center gap-1 min-w-0">
                <span className="truncate font-mono text-ui-fg-base">
                  {priceList.id}
                </span>
                <Copy content={priceList.id} variant="mini" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">Dibuat</span>
              <span className="text-ui-fg-base">
                {formatDateTimeId(priceList.created_at ?? null)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">Diperbarui</span>
              <span className="text-ui-fg-base">
                {formatDateTimeId(priceList.updated_at ?? null)}
              </span>
            </div>
          </div>
        </AdminPanel>
      </div>
    </div>
  )
}
