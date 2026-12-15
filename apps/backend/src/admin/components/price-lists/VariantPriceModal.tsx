import { Button, Input, Label } from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  AdminEmptyState,
  AdminModal,
  AdminSkeleton,
  AdminStatusBadge,
  Tag,
} from "../ui"
import { searchProductVariantsApi } from "./price-list-api"
import type {
  PriceListPriceRecord,
  ProductVariantOption,
  VariantPriceCreateInput,
  VariantPriceUpdateInput,
} from "./types"

export interface AddEditVariantPriceModalProps {
  open: boolean
  editingPrice: PriceListPriceRecord | null
  editingVariantInfo?: ProductVariantOption | null
  saving: boolean
  onClose: () => void
  onCreate: (
    input: VariantPriceCreateInput,
    selectedVariant: ProductVariantOption | null
  ) => Promise<void>
  onUpdate: (input: VariantPriceUpdateInput) => Promise<void>
}

export function AddEditVariantPriceModal({
  open,
  editingPrice,
  editingVariantInfo,
  saving,
  onClose,
  onCreate,
  onUpdate,
}: AddEditVariantPriceModalProps) {
  const isEdit = Boolean(editingPrice)
  const [query, setQuery] = useState("")
  const [options, setOptions] = useState<ProductVariantOption[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantOption | null>(
    null
  )

  const [currencyCode, setCurrencyCode] = useState("idr")
  const [amount, setAmount] = useState("")
  const [minQty, setMinQty] = useState("")
  const [maxQty, setMaxQty] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setQuery("")
    setSearchError(null)
    setFormError(null)
    if (editingPrice) {
      setSelectedVariant(editingVariantInfo ?? null)
      setCurrencyCode((editingPrice.currency_code || "idr").toLowerCase())
      setAmount(String(editingPrice.amount ?? ""))
      setMinQty(
        typeof editingPrice.min_quantity === "number"
          ? String(editingPrice.min_quantity)
          : ""
      )
      setMaxQty(
        typeof editingPrice.max_quantity === "number"
          ? String(editingPrice.max_quantity)
          : ""
      )
    } else {
      setSelectedVariant(null)
      setCurrencyCode("idr")
      setAmount("")
      setMinQty("")
      setMaxQty("")
    }
  }, [open, editingPrice, editingVariantInfo])

  useEffect(() => {
    if (!open || isEdit) return
    let active = true
    const timer = window.setTimeout(async () => {
      setLoadingOptions(true)
      setSearchError(null)
      try {
        const list = await searchProductVariantsApi(query, 50)
        if (active) setOptions(list)
      } catch (err) {
        if (active) {
          setSearchError(
            err instanceof Error ? err.message : "Gagal memuat varian produk."
          )
        }
      } finally {
        if (active) setLoadingOptions(false)
      }
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [open, isEdit, query])

  const handleSubmit = async () => {
    const targetVariantId = isEdit ? editingPrice?.variant_id : selectedVariant?.variant_id
    if (!targetVariantId) {
      setFormError("Pilih varian produk terlebih dahulu.")
      return
    }
    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("Nominal harga khusus harus lebih dari 0.")
      return
    }
    const parsedMin = minQty.trim() ? Number(minQty) : null
    const parsedMax = maxQty.trim() ? Number(maxQty) : null
    if (parsedMin !== null && (!Number.isInteger(parsedMin) || parsedMin < 1)) {
      setFormError("Minimum qty harus berupa bilangan bulat minimal 1.")
      return
    }
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax < 1)) {
      setFormError("Maksimum qty harus berupa bilangan bulat minimal 1.")
      return
    }
    if (parsedMin !== null && parsedMax !== null && parsedMax < parsedMin) {
      setFormError("Maksimum qty tidak boleh lebih kecil dari minimum qty.")
      return
    }

    setFormError(null)
    const normalizedCurrency = currencyCode.trim().toLowerCase() || "idr"
    if (isEdit && editingPrice) {
      await onUpdate({
        id: editingPrice.id,
        variant_id: editingPrice.variant_id,
        currency_code: normalizedCurrency,
        amount: Math.round(parsedAmount),
        min_quantity: parsedMin,
        max_quantity: parsedMax,
      })
    } else {
      await onCreate(
        {
          variant_id: targetVariantId,
          currency_code: normalizedCurrency,
          amount: Math.round(parsedAmount),
          min_quantity: parsedMin,
          max_quantity: parsedMax,
        },
        selectedVariant
      )
    }
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={isEdit ? "Ubah Harga Varian Khusus" : "Tambah Harga Varian Khusus"}
      subtitle={
        isEdit
          ? "Perbarui nominal harga khusus dan batas jumlah pembelian untuk varian ini."
          : "Cari varian produk lalu tentukan harga khusus dalam Rupiah (IDR)."
      }
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            onClick={() => void handleSubmit()}
          >
            {isEdit ? "Simpan Harga" : "Tambahkan Harga"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {isEdit && editingPrice ? (
          <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3.5 py-2.5">
            <div className="text-sm font-semibold text-ui-fg-base">
              {editingVariantInfo
                ? `${editingVariantInfo.product_title} — ${editingVariantInfo.variant_title}`
                : editingPrice.variant_id}
            </div>
            <div className="text-xs text-ui-fg-subtle font-mono mt-0.5">
              {editingVariantInfo?.sku
                ? `SKU: ${editingVariantInfo.sku} • ${editingPrice.variant_id}`
                : editingPrice.variant_id}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label htmlFor="pl-variant-search" size="small" weight="plus">
              Pilih Varian Produk <span className="text-[var(--id-danger)]">*</span>
            </Label>
            <Input
              id="pl-variant-search"
              type="search"
              size="small"
              placeholder="Cari nama produk atau varian..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={saving}
            />
            {searchError ? (
              <p className="text-xs text-[var(--id-danger)]">{searchError}</p>
            ) : null}
            <div className="max-h-52 overflow-y-auto rounded-lg border border-ui-border-base divide-y divide-ui-border-base">
              {loadingOptions ? (
                <div className="p-3.5 flex flex-col gap-2.5">
                  <AdminSkeleton height={16} width="65%" />
                  <AdminSkeleton height={16} width="80%" />
                  <AdminSkeleton height={16} width="55%" />
                </div>
              ) : options.length === 0 ? (
                <AdminEmptyState
                  icon={<Tag className="w-5 h-5" />}
                  title="Varian produk tidak ditemukan"
                  description="Coba kata kunci pencarian lain untuk menemukan varian produk."
                />
              ) : (
                options.map((option) => {
                  const isSelected = selectedVariant?.variant_id === option.variant_id
                  return (
                    <button
                      key={option.variant_id}
                      type="button"
                      onClick={() => setSelectedVariant(option)}
                      className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
                        isSelected
                          ? "bg-[var(--id-brand-soft)]"
                          : "hover:bg-ui-bg-base-hover"
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="truncate font-medium text-ui-fg-base">
                          {option.product_title}
                        </span>
                        <span className="truncate text-xs text-ui-fg-subtle">
                          {option.variant_title}
                          {option.sku ? ` • SKU ${option.sku}` : ""}
                        </span>
                      </div>
                      {isSelected ? (
                        <AdminStatusBadge tone="info" label="Dipilih" />
                      ) : null}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="pl-price-amount" size="small" weight="plus">
              Harga Khusus <span className="text-[var(--id-danger)]">*</span>
            </Label>
            <Input
              id="pl-price-amount"
              type="number"
              min={1}
              size="small"
              placeholder="Contoh: 45000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pl-price-currency" size="small" weight="plus">
              Mata Uang
            </Label>
            <Input
              id="pl-price-currency"
              size="small"
              value={currencyCode.toUpperCase()}
              onChange={(e) => setCurrencyCode(e.target.value.toLowerCase())}
              disabled={saving}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pl-min-qty" size="small" weight="plus">
              Min. Jumlah Beli (Opsional)
            </Label>
            <Input
              id="pl-min-qty"
              type="number"
              min={1}
              size="small"
              placeholder="Contoh: 10"
              value={minQty}
              onChange={(e) => setMinQty(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pl-max-qty" size="small" weight="plus">
              Maks. Jumlah Beli (Opsional)
            </Label>
            <Input
              id="pl-max-qty"
              type="number"
              min={1}
              size="small"
              placeholder="Kosongkan jika tanpa batas"
              value={maxQty}
              onChange={(e) => setMaxQty(e.target.value)}
              disabled={saving}
            />
          </div>
        </div>

        {formError ? (
          <p className="text-xs text-[var(--id-danger)]">{formError}</p>
        ) : null}
      </div>
    </AdminModal>
  )
}
