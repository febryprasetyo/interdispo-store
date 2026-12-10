import { Button } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { AdminPanel, TrashIcon } from "../ui"
import {
  createEmptyAddressState,
  DraftOrderAddressFields,
  toDraftOrderAddressPayload,
  type DraftAddressFormState,
} from "./DraftOrderAddressFields"
import { DraftOrderCustomerSection } from "./DraftOrderCustomerSection"
import { DraftOrderProductPicker } from "./DraftOrderProductPicker"
import {
  createDraftOrderApi,
  listRegionsApi,
  listShippingOptionsApi,
} from "./draft-order-api"
import type {
  CreateDraftOrderInput,
  CustomerSearchOption,
  DraftOrderRecord,
  ProductSearchOption,
  ProductVariantOption,
  RegionOption,
  ShippingOptionItem,
} from "./types"

interface DraftFormLineItem {
  variant_id: string
  productTitle: string
  variantTitle: string
  sku: string | null
  unitPrice: number
  quantity: number
}

export interface DraftOrderFormProps {
  onCreated: (draft: DraftOrderRecord) => void
  onCancel: () => void
  onError?: (message: string | null) => void
}

const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-xs focus:outline-none disabled:opacity-60"
const INPUT_STYLE = {
  backgroundColor: "var(--id-surface)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
} as const

/**
 * 2:1 structured form to create a new Draft Order using UI Kit v2 AdminPanel.
 */
export function DraftOrderForm({ onCreated, onCancel, onError }: DraftOrderFormProps) {
  const [regions, setRegions] = useState<RegionOption[]>([])
  const [shippingOptions, setShippingOptions] = useState<ShippingOptionItem[]>([])
  const [loadingOptions, setLoadingOptions] = useState(true)

  const [regionId, setRegionId] = useState("")
  const [shippingOptionId, setShippingOptionId] = useState("")
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSearchOption | null>(null)
  const [manualEmail, setManualEmail] = useState("")
  const [lineItems, setLineItems] = useState<DraftFormLineItem[]>([])

  const [shippingAddress, setShippingAddress] = useState<DraftAddressFormState>(() =>
    createEmptyAddressState(null, "id")
  )
  const [sameBilling, setSameBilling] = useState(true)
  const [billingAddress, setBillingAddress] = useState<DraftAddressFormState>(() =>
    createEmptyAddressState(null, "id")
  )
  const [note, setNote] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const loadInitial = async () => {
      setLoadingOptions(true)
      try {
        const [regionList, shipList] = await Promise.all([
          listRegionsApi(),
          listShippingOptionsApi().catch(() => [] as ShippingOptionItem[]),
        ])
        if (!active) return
        setRegions(regionList)
        setShippingOptions(shipList)
        const idrRegion =
          regionList.find((r) => r.currency_code.toLowerCase() === "idr") ?? regionList[0]
        if (idrRegion) setRegionId(idrRegion.id)
      } catch (err) {
        if (!active) return
        onError?.(err instanceof Error ? err.message : "Gagal memuat data wilayah & pengiriman.")
      } finally {
        if (active) setLoadingOptions(false)
      }
    }
    void loadInitial()
    return () => {
      active = false
    }
  }, [onError])

  const selectedRegion = useMemo(
    () => regions.find((r) => r.id === regionId) ?? null,
    [regions, regionId]
  )
  const selectedShippingOption = useMemo(
    () => shippingOptions.find((s) => s.id === shippingOptionId) ?? null,
    [shippingOptions, shippingOptionId]
  )

  const handleSelectCustomer = (cust: CustomerSearchOption) => {
    setSelectedCustomer(cust)
    setManualEmail(cust.email)
    setValidationError(null)
    if (cust.phone && !shippingAddress.phone) {
      setShippingAddress((prev) => ({ ...prev, phone: cust.phone ?? prev.phone }))
    }
  }

  const handleAddVariant = (
    product: ProductSearchOption,
    variant: ProductVariantOption,
    quantity: number
  ) => {
    setValidationError(null)
    setLineItems((prev) => {
      const existing = prev.find((item) => item.variant_id === variant.id)
      if (existing) {
        return prev.map((item) =>
          item.variant_id === variant.id
            ? { ...item, quantity: item.quantity + Math.max(1, quantity) }
            : item
        )
      }
      return [
        ...prev,
        {
          variant_id: variant.id,
          productTitle: product.title,
          variantTitle: variant.title,
          sku: variant.sku,
          unitPrice: variant.unitPrice,
          quantity: Math.max(1, quantity),
        },
      ]
    })
  }

  const handleQtyChange = (variantId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setLineItems((prev) => prev.filter((item) => item.variant_id !== variantId))
      return
    }
    setLineItems((prev) =>
      prev.map((item) => (item.variant_id === variantId ? { ...item, quantity: nextQty } : item))
    )
  }

  const itemsSubtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [lineItems]
  )
  const totalUnits = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.quantity, 0),
    [lineItems]
  )
  const shippingFee = selectedShippingOption?.amount ?? 0
  const estimatedTotal = itemsSubtotal + shippingFee

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    onError?.(null)

    if (!regionId) {
      setValidationError("Pilih wilayah dan mata uang terlebih dahulu.")
      return
    }
    const emailValue = (selectedCustomer?.email || manualEmail).trim()
    if (!emailValue) {
      setValidationError("Pilih pelanggan terdaftar atau masukkan alamat email pelanggan.")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      setValidationError("Format alamat email tidak valid.")
      return
    }
    if (lineItems.length === 0) {
      setValidationError("Tambahkan minimal 1 item produk ke draf pesanan.")
      return
    }

    setValidationError(null)
    setSubmitting(true)
    try {
      const shippingPayload = toDraftOrderAddressPayload(shippingAddress)
      const billingPayload = sameBilling
        ? shippingPayload
        : toDraftOrderAddressPayload(billingAddress)

      const payload: CreateDraftOrderInput = {
        region_id: regionId,
        currency_code: selectedRegion?.currency_code ?? "idr",
        email: emailValue,
        customer_id: selectedCustomer?.id,
        shipping_address: shippingPayload,
        billing_address: billingPayload,
        items: lineItems.map((item) => ({
          variant_id: item.variant_id,
          quantity: item.quantity,
        })),
        ...(shippingOptionId
          ? { shipping_methods: [{ shipping_option_id: shippingOptionId }] }
          : {}),
        ...(note.trim() ? { metadata: { note: note.trim() } } : {}),
      }

      const created = await createDraftOrderApi(payload)
      onCreated(created)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat draf pesanan."
      setValidationError(msg)
      onError?.(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start"
    >
      {/* Left 2/3 column */}
      <div className="xl:col-span-2 flex flex-col gap-5">
        <DraftOrderCustomerSection
          selectedCustomer={selectedCustomer}
          manualEmail={manualEmail}
          regionId={regionId}
          regions={regions}
          loadingOptions={loadingOptions}
          disabled={submitting}
          onSelectCustomer={handleSelectCustomer}
          onClearCustomer={() => setSelectedCustomer(null)}
          onEmailChange={(next) => {
            setManualEmail(next)
            if (selectedCustomer && next !== selectedCustomer.email) {
              setSelectedCustomer(null)
            }
          }}
          onRegionChange={setRegionId}
        />

        {/* 2. Daftar Item Produk */}
        <AdminPanel
          title="Daftar Item Produk"
          description="Cari produk dari katalog, lalu tambahkan varian dan atur kuantitas."
        >
          <div className="flex flex-col gap-4">
            <DraftOrderProductPicker
              disabled={submitting}
              onAddVariant={handleAddVariant}
            />

            {lineItems.length > 0 ? (
              <div
                className="rounded-lg border divide-y overflow-hidden"
                style={{ borderColor: "var(--id-border)" }}
              >
                {lineItems.map((item) => (
                  <div
                    key={item.variant_id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    style={{ backgroundColor: "var(--id-surface-subtle)" }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                        {item.productTitle}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: "var(--id-text-muted)" }}>
                        {item.variantTitle}
                        {item.sku ? ` • ${item.sku}` : ""} • {formatRupiah(item.unitPrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        disabled={submitting}
                        onChange={(e) =>
                          handleQtyChange(item.variant_id, Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-16 rounded border px-2 py-1 text-xs font-mono text-center"
                        style={INPUT_STYLE}
                        aria-label={`Jumlah ${item.productTitle}`}
                      />
                      <span
                        className="font-mono font-semibold w-24 text-right"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleQtyChange(item.variant_id, 0)}
                        className="p-1.5 rounded hover:opacity-80"
                        style={{ color: "var(--tag-red-text)" }}
                        aria-label="Hapus item"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </AdminPanel>

        {/* 3. Alamat Pengiriman & Alamat Tagihan */}
        <AdminPanel
          title="Alamat Pengiriman & Alamat Tagihan"
          description="Isi tujuan pengiriman produk dan alamat penagihan."
        >
          <div className="flex flex-col gap-4">
            <DraftOrderAddressFields
              prefix="new-shipping"
              value={shippingAddress}
              disabled={submitting}
              onChange={setShippingAddress}
            />

            <div className="pt-3 border-t flex flex-col gap-3" style={{ borderColor: "var(--id-border)" }}>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sameBilling}
                  disabled={submitting}
                  onChange={(e) => setSameBilling(e.target.checked)}
                  className="rounded accent-[#014ea2]"
                />
                <span className="font-medium" style={{ color: "var(--id-heading)" }}>
                  Alamat tagihan sama dengan alamat pengiriman
                </span>
              </label>

              {!sameBilling ? (
                <DraftOrderAddressFields
                  prefix="new-billing"
                  value={billingAddress}
                  disabled={submitting}
                  onChange={setBillingAddress}
                />
              ) : null}
            </div>
          </div>
        </AdminPanel>

        {/* 4. Metode Pengiriman & Catatan Draf */}
        <AdminPanel
          title="Metode Pengiriman & Catatan Draf"
          description="Pilih opsi pengiriman (opsional) dan tambahkan catatan internal draf."
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="draft-shipping-option"
                className="text-xs font-medium"
                style={{ color: "var(--id-heading)" }}
              >
                Opsi Pengiriman
              </label>
              <select
                id="draft-shipping-option"
                value={shippingOptionId}
                disabled={submitting || loadingOptions}
                onChange={(e) => setShippingOptionId(e.target.value)}
                className={INPUT_CLASS}
                style={INPUT_STYLE}
              >
                <option value="">Tanpa metode pengiriman (atur nanti)</option>
                {shippingOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} — {formatRupiah(opt.amount)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="draft-note" className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
                Catatan Draf (Opsional)
              </label>
              <textarea
                id="draft-note"
                rows={3}
                value={note}
                disabled={submitting}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Penawaran pengadaan klinik bulan ini, pengiriman prioritas..."
                className={`${INPUT_CLASS} resize-none`}
                style={INPUT_STYLE}
              />
            </div>
          </div>
        </AdminPanel>
      </div>

      {/* Right 1/3 live summary */}
      <div className="xl:col-span-1 xl:sticky xl:top-4">
        <AdminPanel
          title="Ringkasan Draf Pesanan"
          description="Pratinjau estimasi sebelum draf disimpan."
        >
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Pelanggan</span>
              <span className="font-semibold truncate max-w-[180px]" style={{ color: "var(--id-heading)" }}>
                {selectedCustomer?.name || manualEmail.trim() || "Belum diisi"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Wilayah / Mata Uang</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                {selectedRegion
                  ? `${selectedRegion.name} (${selectedRegion.currency_code.toUpperCase()})`
                  : "IDR"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Total Item</span>
              <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                {lineItems.length} produk ({totalUnits} unit)
              </span>
            </div>

            <div className="pt-3 border-t flex flex-col gap-2" style={{ borderColor: "var(--id-border)" }}>
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Subtotal Produk</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                  {formatRupiah(itemsSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--id-text-muted)" }}>Estimasi Ongkir</span>
                <span className="font-mono font-medium" style={{ color: "var(--id-text)" }}>
                  {formatRupiah(shippingFee)}
                </span>
              </div>
              <div
                className="flex items-center justify-between pt-2 border-t text-sm font-bold"
                style={{ borderColor: "var(--id-border)", color: "var(--id-heading)" }}
              >
                <span>Estimasi Total</span>
                <span className="font-mono">{formatRupiah(estimatedTotal)}</span>
              </div>
            </div>

            {validationError ? (
              <div
                className="rounded-lg border px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: "var(--tag-red-bg)",
                  borderColor: "var(--tag-red-border)",
                  color: "var(--tag-red-text)",
                }}
              >
                {validationError}
              </div>
            ) : null}

            <div className="pt-2 flex flex-col gap-2">
              <Button type="submit" variant="primary" size="base" disabled={submitting} className="w-full">
                {submitting ? "Menyimpan Draf..." : "Simpan Draf Pesanan"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="base"
                disabled={submitting}
                onClick={onCancel}
                className="w-full"
              >
                Batal
              </Button>
            </div>
          </div>
        </AdminPanel>
      </div>
    </form>
  )
}
