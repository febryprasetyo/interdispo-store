import { useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import { AdminModal } from "../ui"
import { openBatchPrintWindow } from "./print-labels-html"
import {
  DEFAULT_SHIPPING_LABEL_SETTINGS,
  type ShippingLabelPaperSize,
  type ShippingLabelSettings,
} from "./shipping-label-format"
import { ShippingLabelPreviewCard } from "./shipping-label-preview-card"

export interface ShippingLabelData {
  orderId: string
  displayId: string
  waybillId: string
  referenceId: string
  routingCode: string | null
  trackingId: string | null
  courierCode: string
  courierName: string
  courierLogoUrl?: string | null
  brandLogoUrl?: string | null
  serviceName: string
  shippingFee: number
  insuranceFee: number
  totalQuantity: number
  totalWeightGrams: number
  origin: {
    contactName: string
    contactPhone: string
    address: string
    postalCode: string
  }
  destination: {
    recipientName: string
    recipientPhone: string
    streetAddress: string
    district?: string
    city?: string
    province?: string
    postalCode: string
  }
  items: Array<{
    title: string
    sku: string | null
    quantity: number
    weightGrams: number
  }>
  note: string
}

interface ShippingLabelModalProps {
  orderId: string | null
  onClose: () => void
  onPrinted?: () => void
}

/**
 * Custom Interdispo printable shipping label modal (zero third-party aggregator branding).
 */
export function ShippingLabelModal({
  orderId,
  onClose,
  onPrinted,
}: ShippingLabelModalProps) {
  const [label, setLabel] = useState<ShippingLabelData | null>(null)
  const [settings, setSettings] = useState<ShippingLabelSettings>(
    DEFAULT_SHIPPING_LABEL_SETTINGS
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paperSize, setPaperSize] = useState<ShippingLabelPaperSize>(
    DEFAULT_SHIPPING_LABEL_SETTINGS.defaultPaperSize
  )

  useEffect(() => {
    if (!orderId) {
      setLabel(null)
      setError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)

    rbacFetch(`/admin/shipping/${encodeURIComponent(orderId)}/label`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          label?: ShippingLabelData
          settings?: ShippingLabelSettings
          message?: string
        }
        if (!res.ok || !data.label) {
          throw new Error(data.message ?? "Gagal memuat data label pengiriman.")
        }
        if (!cancelled) {
          const resolvedSettings = data.settings ?? DEFAULT_SHIPPING_LABEL_SETTINGS
          setLabel(data.label)
          setSettings(resolvedSettings)
          setPaperSize(resolvedSettings.defaultPaperSize)
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [orderId])

  const handlePrint = async () => {
    if (!label) return
    openBatchPrintWindow([label], paperSize, settings)
    try {
      await rbacFetch("/admin/shipping/labels/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: [label.orderId], markPrinted: true }),
      })
      onPrinted?.()
    } catch {
      // Print window already opened
    }
  }

  if (!orderId) return null

  return (
    <AdminModal
      open={Boolean(orderId)}
      onClose={onClose}
      title={`Cetak Label Pengiriman${label ? ` • ${label.displayId}` : ""}`}
      subtitle="Label pengiriman Interdispo, siap cetak di kertas thermal 100×150 mm atau A4"
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 text-xs">
            <span style={{ color: "var(--id-text-muted)" }}>Ukuran Kertas:</span>
            <select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as ShippingLabelPaperSize)}
              className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--id-bg-surface)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <option value="thermal">Thermal 100×150 mm (A6)</option>
              <option value="a4">Kertas A4</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--id-bg-surface)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={!label}
              onClick={() => void handlePrint()}
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--id-primary)",
                color: "#ffffff",
              }}
            >
              Cetak Label
            </button>
          </div>
        </div>
      }
    >
      {loading && (
        <div className="py-10 text-center text-xs" style={{ color: "var(--id-text-muted)" }}>
          Memuat data resi...
        </div>
      )}

      {error && (
        <div
          className="rounded-lg border p-3 text-xs"
          style={{
            borderColor: "var(--id-danger-border, #fecaca)",
            backgroundColor: "var(--id-danger-bg, #fef2f2)",
            color: "var(--id-danger-text, #b91c1c)",
          }}
        >
          {error}
        </div>
      )}

      {label && !loading && (
        <ShippingLabelPreviewCard
          label={label}
          settings={settings}
          paperSize={paperSize}
        />
      )}
    </AdminModal>
  )
}
