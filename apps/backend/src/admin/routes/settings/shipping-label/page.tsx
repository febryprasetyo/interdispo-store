import { useCallback, useEffect, useMemo, useState } from "react"
import "../../../styles/interdispo-admin.css"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { openBatchPrintWindow } from "../../../components/shipping/print-labels-html"
import {
  buildSampleShippingLabel,
  SAMPLE_COURIER_OPTIONS,
  type SampleCourierCode,
  type SamplePreviewLogos,
} from "../../../components/shipping/sample-shipping-label"
import {
  DEFAULT_SHIPPING_LABEL_SETTINGS,
  type ShippingLabelSettings,
} from "../../../components/shipping/shipping-label-format"
import { ShippingLabelPreviewCard } from "../../../components/shipping/shipping-label-preview-card"
import { ShippingLabelSettingsPanel } from "../../../components/shipping/shipping-label-settings-panel"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ArrowUturnLeft,
  DocumentText,
  SectionCard,
  SpinnerIcon,
  type AdminFeedbackType,
} from "../../../components/ui"
import { rbacFetch, useAdminAccess } from "../../../lib/admin-access"

function areSettingsEqual(a: ShippingLabelSettings, b: ShippingLabelSettings): boolean {
  return (
    a.showInsurance === b.showInsurance &&
    a.showInsuranceNominal === b.showInsuranceNominal &&
    a.showShippingFee === b.showShippingFee &&
    a.showItemList === b.showItemList &&
    a.showItemDescription === b.showItemDescription &&
    a.showItemSku === b.showItemSku &&
    a.showSenderPhone === b.showSenderPhone &&
    a.showSenderAddress === b.showSenderAddress &&
    a.maskRecipientPhone === b.maskRecipientPhone &&
    a.maskRecipientName === b.maskRecipientName &&
    a.defaultPaperSize === b.defaultPaperSize
  )
}

function ShippingLabelSettingsContent() {
  const { can } = useAdminAccess()
  const readOnly = !can("action.manage_store_config")

  const [savedSettings, setSavedSettings] = useState<ShippingLabelSettings>(DEFAULT_SHIPPING_LABEL_SETTINGS)
  const [settings, setSettings] = useState<ShippingLabelSettings>(DEFAULT_SHIPPING_LABEL_SETTINGS)
  const [previewLogos, setPreviewLogos] = useState<SamplePreviewLogos | undefined>(undefined)
  const [courierCode, setCourierCode] = useState<SampleCourierCode>("jne")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: AdminFeedbackType; message: string } | null>(null)

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/shipping-label")
      const data = (await res.json().catch(() => ({}))) as {
        settings?: ShippingLabelSettings
        previewLogos?: SamplePreviewLogos
        message?: string
      }
      if (!res.ok || !data.settings) {
        throw new Error(data.message ?? "Gagal memuat pengaturan label pengiriman.")
      }
      setSavedSettings(data.settings)
      setSettings(data.settings)
      if (data.previewLogos) {
        setPreviewLogos(data.previewLogos)
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memuat pengaturan label pengiriman.",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const sampleLabel = useMemo(
    () => buildSampleShippingLabel(courierCode, previewLogos),
    [courierCode, previewLogos]
  )
  const hasChanges = !areSettingsEqual(settings, savedSettings)
  const isDefault = areSettingsEqual(settings, DEFAULT_SHIPPING_LABEL_SETTINGS)

  const handleSave = async () => {
    if (readOnly || saving || !hasChanges) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/shipping-label", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      })
      const data = (await res.json().catch(() => ({}))) as { settings?: ShippingLabelSettings; message?: string }
      if (!res.ok || !data.settings) {
        throw new Error(data.message ?? "Gagal menyimpan pengaturan label pengiriman.")
      }
      setSavedSettings(data.settings)
      setSettings(data.settings)
      setFeedback({ type: "success", message: "Pengaturan label pengiriman berhasil disimpan." })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal menyimpan pengaturan label pengiriman.",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefault = () => {
    if (readOnly || loading || saving) return
    setSettings({ ...DEFAULT_SHIPPING_LABEL_SETTINGS })
    setFeedback({
      type: "info",
      message: "Pengaturan dikembalikan ke standar default. Klik Simpan Pengaturan untuk menerapkan.",
    })
  }

  const handlePrintSample = () => {
    const opened = openBatchPrintWindow([sampleLabel], settings.defaultPaperSize, settings)
    if (!opened) {
      setFeedback({
        type: "warning",
        message: "Pop-up diblokir oleh browser. Izinkan pop-up untuk mencetak contoh resi.",
      })
    }
  }

  const paperSizeLabel =
    settings.defaultPaperSize === "thermal" ? "Thermal 100×150 mm (A6)" : "Kertas A4"

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        title="Pengaturan Label Pengiriman"
        subtitle="Atur informasi yang ditampilkan atau disensor pada resi pengiriman Thermal dan A4."
        actions={
          <>
            <button
              type="button"
              disabled={readOnly || loading || saving || isDefault}
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs font-semibold text-[var(--id-heading)] hover:bg-[var(--id-surface-muted)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowUturnLeft className="h-3.5 w-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handlePrintSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs font-semibold text-[var(--id-heading)] hover:bg-[var(--id-surface-muted)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <DocumentText className="h-3.5 w-3.5" />
              Cetak / Simpan PDF Contoh
            </button>
            <button
              type="button"
              disabled={readOnly || loading || saving || !hasChanges}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--id-primary)] px-4 py-2 text-xs font-semibold text-[var(--id-on-primary)] hover:bg-[var(--id-primary-hover)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <SpinnerIcon className="h-3.5 w-3.5" /> : null}
              Simpan Pengaturan
            </button>
          </>
        }
      />

      {readOnly ? (
        <AdminFeedbackBanner
          type="info"
          message="Mode baca saja. Diperlukan izin kelola konfigurasi toko untuk menyimpan perubahan pengaturan label."
        />
      ) : null}

      {feedback ? (
        <AdminFeedbackBanner type={feedback.type} message={feedback.message} onClose={() => setFeedback(null)} />
      ) : null}

      {loading ? (
        <SectionCard title="Memuat Pengaturan Label">
          <div className="flex items-center gap-2 text-xs text-[var(--id-text-muted)]">
            <SpinnerIcon className="h-4 w-4" />
            Mengambil konfigurasi label pengiriman...
          </div>
        </SectionCard>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-5 items-start">
          <ShippingLabelSettingsPanel settings={settings} onChange={setSettings} disabled={readOnly || saving} />

          <SectionCard
            title="Pratinjau Label"
            subtitle="Tampilan resi diperbarui secara langsung setiap kali opsi di sebelah kiri diubah."
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[var(--id-text-muted)] mr-1">Kurir Contoh:</span>
                {SAMPLE_COURIER_OPTIONS.map((opt) => {
                  const active = opt.code === courierCode
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setCourierCode(opt.code)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--id-primary)] bg-[var(--id-primary-soft)] text-[var(--id-primary)]"
                          : "border-[var(--id-border)] bg-[var(--id-surface)] text-[var(--id-text-muted)] hover:bg-[var(--id-surface-muted)] hover:text-[var(--id-heading)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              <span className="inline-flex items-center rounded-md border border-[var(--id-border)] bg-[var(--id-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--id-heading)]">
                {paperSizeLabel}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--id-border)] bg-[var(--id-surface-muted)] p-4 sm:p-6 flex justify-center overflow-x-auto">
              <div className="w-full max-w-lg shadow-sm">
                <ShippingLabelPreviewCard
                  label={sampleLabel}
                  settings={settings}
                  paperSize={settings.defaultPaperSize}
                />
              </div>
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  )
}

export default function ShippingLabelSettingsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.store_settings">
      <ShippingLabelSettingsContent />
    </RoutePermissionGuard>
  )
}
