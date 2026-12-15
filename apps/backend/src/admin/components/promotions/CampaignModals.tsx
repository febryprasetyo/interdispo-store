import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { AdminModal, ConfirmDeleteModal } from "../ui"
import {
  type CampaignBudgetType,
  type CampaignRecord,
  type CreateCampaignInput,
  fromDateInputValue,
  slugifyCampaignIdentifier,
  toDateInputValue,
  type UpdateCampaignInput,
} from "./types"

const FIELD_STYLE = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

export interface CreateEditCampaignModalProps {
  open: boolean
  campaign: CampaignRecord | null
  saving: boolean
  onClose: () => void
  onSubmit: (payload: CreateCampaignInput | UpdateCampaignInput) => Promise<void>
}

export function CreateEditCampaignModal({
  open,
  campaign,
  saving,
  onClose,
  onSubmit,
}: CreateEditCampaignModalProps) {
  const isEdit = Boolean(campaign)
  const [name, setName] = useState("")
  const [identifier, setIdentifier] = useState("")
  const [identifierTouched, setIdentifierTouched] = useState(false)
  const [description, setDescription] = useState("")
  const [startsAt, setStartsAt] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [budgetType, setBudgetType] = useState<CampaignBudgetType>("usage")
  const [budgetLimit, setBudgetLimit] = useState("")
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(campaign?.name ?? "")
    setIdentifier(campaign?.campaign_identifier ?? "")
    setIdentifierTouched(Boolean(campaign))
    setDescription(campaign?.description ?? "")
    setStartsAt(toDateInputValue(campaign?.starts_at))
    setEndsAt(toDateInputValue(campaign?.ends_at))
    setBudgetType(campaign?.budget?.type === "spend" ? "spend" : "usage")
    setBudgetLimit(
      campaign?.budget?.limit != null ? String(campaign.budget.limit) : ""
    )
    setValidationError(null)
  }, [open, campaign])

  const handleNameChange = (value: string) => {
    setName(value)
    if (!identifierTouched && !isEdit) {
      setIdentifier(slugifyCampaignIdentifier(value))
    }
  }

  const handleSave = async () => {
    const trimmedName = name.trim()
    const normalizedIdentifier = slugifyCampaignIdentifier(
      identifier.trim() || trimmedName
    )
    if (!trimmedName) {
      setValidationError("Nama kampanye wajib diisi.")
      return
    }
    if (!normalizedIdentifier) {
      setValidationError("Identifier kampanye wajib diisi.")
      return
    }
    if (startsAt && endsAt && startsAt > endsAt) {
      setValidationError("Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.")
      return
    }

    const parsedLimit =
      budgetLimit.trim() !== "" ? Number(budgetLimit.trim()) : null
    if (parsedLimit !== null && (!Number.isFinite(parsedLimit) || parsedLimit < 0)) {
      setValidationError("Batas budget harus berupa angka 0 atau lebih.")
      return
    }

    setValidationError(null)

    if (isEdit) {
      const payload: UpdateCampaignInput = {
        name: trimmedName,
        campaign_identifier: normalizedIdentifier,
        description: description.trim() || null,
        starts_at: fromDateInputValue(startsAt, false),
        ends_at: fromDateInputValue(endsAt, true),
        ...(campaign?.budget
          ? { budget: { limit: parsedLimit } }
          : {}),
      }
      await onSubmit(payload)
      return
    }

    const payload: CreateCampaignInput = {
      name: trimmedName,
      campaign_identifier: normalizedIdentifier,
      description: description.trim() || null,
      starts_at: fromDateInputValue(startsAt, false),
      ends_at: fromDateInputValue(endsAt, true),
      ...(parsedLimit !== null
        ? {
            budget: {
              type: budgetType,
              limit: parsedLimit,
              ...(budgetType === "spend" ? { currency_code: "idr" } : {}),
            },
          }
        : {}),
    }
    await onSubmit(payload)
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={isEdit ? "Edit Kampanye & Budget" : "Buat Kampanye Baru"}
      subtitle={
        isEdit
          ? "Perbarui informasi periode dan batas budget kampanye promosi."
          : "Kelompokkan promo dalam satu periode dengan kontrol batas budget."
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
            {isEdit ? "Simpan Perubahan" : "Buat Kampanye"}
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
            <span className="text-xs font-semibold text-ui-fg-base">Nama Kampanye *</span>
            <input
              type="text"
              value={name}
              disabled={saving}
              placeholder="Contoh: Promo Akhir Tahun Klinik"
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Identifier *</span>
            <input
              type="text"
              value={identifier}
              disabled={saving}
              placeholder="promo-akhir-tahun"
              onChange={(e) => {
                setIdentifierTouched(true)
                setIdentifier(e.target.value)
              }}
              className="w-full rounded-lg px-3 py-2 text-sm font-mono"
              style={FIELD_STYLE}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ui-fg-base">Deskripsi</span>
          <textarea
            rows={2}
            value={description}
            disabled={saving}
            placeholder="Catatan singkat tujuan kampanye..."
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={FIELD_STYLE}
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Tanggal Mulai</span>
            <input
              type="date"
              value={startsAt}
              disabled={saving}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Tanggal Berakhir</span>
            <input
              type="date"
              value={endsAt}
              disabled={saving}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">Tipe Budget</span>
            <select
              value={budgetType}
              disabled={saving || isEdit}
              onChange={(e) => setBudgetType(e.target.value as CampaignBudgetType)}
              className="w-full rounded-lg px-3 py-2 text-sm"
              style={FIELD_STYLE}
            >
              <option value="usage">Jumlah Pemakaian (Usage)</option>
              <option value="spend">Total Nominal Diskon (IDR)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ui-fg-base">
              {budgetType === "spend" ? "Batas Budget (IDR)" : "Batas Pemakaian"}
            </span>
            <input
              type="number"
              min={0}
              value={budgetLimit}
              disabled={saving || (isEdit && !campaign?.budget)}
              placeholder="Kosongkan jika tanpa batas"
              onChange={(e) => setBudgetLimit(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm font-mono"
              style={FIELD_STYLE}
            />
          </label>
        </div>
      </div>
    </AdminModal>
  )
}

export function DeleteCampaignModal({
  open,
  campaign,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  campaign: CampaignRecord | null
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
      title="Hapus Kampanye?"
      confirmLabel="Ya, Hapus Kampanye"
      description={
        <span>
          Kampanye <strong>{campaign?.name ?? "-"}</strong> akan dihapus permanen. Promo
          yang sebelumnya terhubung tetap tersimpan tanpa kampanye.
        </span>
      }
    />
  )
}
