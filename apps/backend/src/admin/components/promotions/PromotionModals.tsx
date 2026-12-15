import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { AdminModal, ConfirmDeleteModal, ToggleSwitch } from "../ui"
import type {
  ApplicationMethodTargetType,
  ApplicationMethodType,
  CampaignRecord,
  CreatePromotionInput,
  PromotionRecord,
  PromotionStatus,
  PromotionType,
  UpdatePromotionInput,
} from "./types"

const FIELD_STYLE = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

export interface CreateEditPromotionModalProps {
  open: boolean
  promotion: PromotionRecord | null
  campaigns: CampaignRecord[]
  saving: boolean
  onClose: () => void
  onSubmit: (payload: CreatePromotionInput | UpdatePromotionInput) => Promise<void>
}

export function CreateEditPromotionModal({
  open,
  promotion,
  campaigns,
  saving,
  onClose,
  onSubmit,
}: CreateEditPromotionModalProps) {
  const isEdit = Boolean(promotion)
  const [code, setCode] = useState("")
  const [type, setType] = useState<PromotionType>("standard")
  const [methodType, setMethodType] = useState<ApplicationMethodType>("percentage")
  const [targetType, setTargetType] = useState<ApplicationMethodTargetType>("order")
  const [valueInput, setValueInput] = useState("")
  const [buyMinQty, setBuyMinQty] = useState("2")
  const [applyToQty, setApplyToQty] = useState("1")
  const [isAutomatic, setIsAutomatic] = useState(false)
  const [campaignId, setCampaignId] = useState("")
  const [status, setStatus] = useState<PromotionStatus>("active")
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setCode(promotion?.code ?? "")
    setType(promotion?.type ?? "standard")
    setMethodType(promotion?.application_method?.type ?? "percentage")
    setTargetType(promotion?.application_method?.target_type ?? "order")
    setValueInput(
      typeof promotion?.application_method?.value === "number"
        ? String(promotion.application_method.value)
        : ""
    )
    setBuyMinQty(
      typeof promotion?.application_method?.buy_rules_min_quantity === "number"
        ? String(promotion.application_method.buy_rules_min_quantity)
        : "2"
    )
    setApplyToQty(
      typeof promotion?.application_method?.apply_to_quantity === "number"
        ? String(promotion.application_method.apply_to_quantity)
        : "1"
    )
    setIsAutomatic(Boolean(promotion?.is_automatic))
    setCampaignId(promotion?.campaign_id ?? promotion?.campaign?.id ?? "")
    setStatus(promotion?.status ?? "active")
    setValidationError(null)
  }, [open, promotion])

  const handleTypeChange = (nextType: PromotionType) => {
    setType(nextType)
    if (nextType === "buyget") {
      setTargetType("items")
    }
  }

  const handleSave = async () => {
    const trimmedCode = code.trim().toUpperCase()
    if (!trimmedCode) {
      setValidationError("Kode promo wajib diisi.")
      return
    }
    const numericValue = Number(valueInput)
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setValidationError("Nilai diskon harus berupa angka lebih dari 0.")
      return
    }
    if (methodType === "percentage" && numericValue > 100) {
      setValidationError("Diskon persentase tidak boleh melebihi 100%.")
      return
    }

    const effectiveTarget: ApplicationMethodTargetType =
      type === "buyget" ? "items" : targetType
    const allocation =
      effectiveTarget === "items"
        ? type === "buyget"
          ? "each"
          : "across"
        : undefined

    const applicationMethod: CreatePromotionInput["application_method"] = {
      type: methodType,
      target_type: effectiveTarget,
      value: numericValue,
      ...(methodType === "fixed" ? { currency_code: "idr" } : {}),
      ...(allocation ? { allocation } : {}),
      ...(type === "buyget"
        ? {
            buy_rules_min_quantity: Math.max(1, Number(buyMinQty) || 1),
            apply_to_quantity: Math.max(1, Number(applyToQty) || 1),
          }
        : {}),
    }

    setValidationError(null)
    await onSubmit({
      code: trimmedCode,
      type,
      status,
      is_automatic: isAutomatic,
      campaign_id: campaignId || null,
      application_method: applicationMethod,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={isEdit ? "Edit Promo & Voucher" : "Buat Promo Baru"}
      subtitle={
        isEdit
          ? "Perbarui kode, metode diskon, status, atau kampanye promo."
          : "Atur kode voucher atau diskon otomatis untuk pelanggan."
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
            onClick={() => void handleSave()}
          >
            {isEdit ? "Simpan Perubahan" : "Buat Promo"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {validationError ? (
          <p className="text-xs font-medium text-ui-fg-error">{validationError}</p>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Kode Promo *</span>
            <input
              type="text"
              value={code}
              disabled={saving}
              placeholder="Contoh: HEMAT10"
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full rounded-lg px-3 py-2 text-sm font-mono uppercase"
              style={FIELD_STYLE}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Status</span>
            <select
              value={status}
              disabled={saving}
              onChange={(e) => setStatus(e.target.value as PromotionStatus)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            >
              <option value="active">Aktif</option>
              <option value="draft">Draft</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Tipe Promo</span>
            <select
              value={type}
              disabled={saving || isEdit}
              onChange={(e) => handleTypeChange(e.target.value as PromotionType)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            >
              <option value="standard">Standar</option>
              <option value="buyget">Beli X Gratis Y (BuyGet)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Target Diskon</span>
            <select
              value={type === "buyget" ? "items" : targetType}
              disabled={saving || type === "buyget"}
              onChange={(e) =>
                setTargetType(e.target.value as ApplicationMethodTargetType)
              }
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            >
              <option value="order">Total Pesanan</option>
              <option value="items">Item Produk</option>
              <option value="shipping_methods">Ongkos Kirim</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Metode Diskon</span>
            <select
              value={methodType}
              disabled={saving}
              onChange={(e) => setMethodType(e.target.value as ApplicationMethodType)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            >
              <option value="percentage">Persentase (%)</option>
              <option value="fixed">Nominal Tetap (IDR)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">
              {methodType === "percentage" ? "Nilai Diskon (%) *" : "Nilai Diskon (IDR) *"}
            </span>
            <input
              type="number"
              min={1}
              max={methodType === "percentage" ? 100 : undefined}
              value={valueInput}
              disabled={saving}
              placeholder={methodType === "percentage" ? "10" : "25000"}
              onChange={(e) => setValueInput(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm font-mono"
              style={FIELD_STYLE}
            />
          </label>
        </div>

        {type === "buyget" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ui-fg-base">
                Minimal Beli (Qty)
              </span>
              <input
                type="number"
                min={1}
                value={buyMinQty}
                disabled={saving}
                onChange={(e) => setBuyMinQty(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm font-mono"
                style={FIELD_STYLE}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ui-fg-base">
                Jumlah Item Terdiskon (Qty)
              </span>
              <input
                type="number"
                min={1}
                value={applyToQty}
                disabled={saving}
                onChange={(e) => setApplyToQty(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm font-mono"
                style={FIELD_STYLE}
              />
            </label>
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">
            Kampanye (Opsional)
          </span>
          <select
            value={campaignId}
            disabled={saving}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          >
            <option value="">Tanpa kampanye</option>
            {campaigns.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.name} ({camp.campaign_identifier})
              </option>
            ))}
          </select>
        </label>

        <ToggleSwitch
          checked={isAutomatic}
          disabled={saving}
          onChange={setIsAutomatic}
          label="Terapkan Otomatis saat Checkout"
          description="Jika aktif, promo diterapkan otomatis tanpa pelanggan memasukkan kode voucher."
        />
      </div>
    </AdminModal>
  )
}

export function DeletePromotionModal({
  open,
  promotion,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  promotion: PromotionRecord | null
  loading: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title="Hapus Promo?"
      confirmLabel="Ya, Hapus Promo"
      description={
        <span>
          Promo dengan kode <strong className="font-mono">{promotion?.code ?? "-"}</strong>{" "}
          akan dihapus permanen dan tidak lagi berlaku saat checkout.
        </span>
      }
    />
  )
}
