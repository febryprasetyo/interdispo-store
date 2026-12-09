import { useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import { formatRupiah } from "../../lib/format"
import { AdminModal } from "../ui"
import { encodeCode128B } from "./code128-svg"
import { openBatchPrintWindow } from "./print-labels-html"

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

function BarcodePreview({ value, height = 44 }: { value: string; height?: number }) {
  const { width, bars } = encodeCode128B(value)
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full block"
      style={{ height: `${height}px` }}
      aria-label={`Barcode ${value}`}
    >
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.w} height={height} fill="#000000" />
      ))}
    </svg>
  )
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paperSize, setPaperSize] = useState<"thermal" | "a4">("thermal")
  const [courierLogoFailed, setCourierLogoFailed] = useState(false)
  const [brandLogoFailed, setBrandLogoFailed] = useState(false)

  useEffect(() => {
    setCourierLogoFailed(false)
    setBrandLogoFailed(false)
  }, [label?.orderId, label?.courierLogoUrl, label?.brandLogoUrl])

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
          message?: string
        }
        if (!res.ok || !data.label) {
          throw new Error(data.message ?? "Gagal memuat data label pengiriman.")
        }
        if (!cancelled) setLabel(data.label)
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
    openBatchPrintWindow([label], paperSize)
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
              onChange={(e) => setPaperSize(e.target.value as "thermal" | "a4")}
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
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {label && !loading && (
        <div className="mx-auto max-w-lg border-2 border-black bg-white text-black text-xs leading-snug">
          <div className="flex items-center justify-between gap-3 border-b-2 border-black px-3 py-2.5">
            <div className="flex flex-col items-start gap-1 min-w-0">
              {label.courierLogoUrl && !courierLogoFailed ? (
                <img
                  src={label.courierLogoUrl}
                  alt={label.courierName}
                  onError={() => setCourierLogoFailed(true)}
                  className="h-10 max-w-[150px] w-auto object-contain object-left block"
                />
              ) : (
                <div className="inline-block border-2 border-black px-2 py-0.5 text-sm font-black uppercase tracking-wide">
                  {label.courierName}
                </div>
              )}
              <div className="text-[10px] font-bold uppercase text-neutral-700 leading-tight">
                {label.serviceName}
                {label.routingCode ? ` • Rute: ${label.routingCode}` : ""}
              </div>
            </div>
            <div className="flex items-center justify-end shrink-0">
              {label.brandLogoUrl && !brandLogoFailed ? (
                <img
                  src={label.brandLogoUrl}
                  alt="Interdispo"
                  onError={() => setBrandLogoFailed(true)}
                  className="h-8 max-w-[140px] w-auto object-contain object-right block"
                />
              ) : (
                <div className="text-right">
                  <div className="text-base font-black tracking-wide">INTERDISPO</div>
                </div>
              )}
            </div>
          </div>

          <div className="border-b border-black px-3 py-2 text-center">
            <BarcodePreview value={label.waybillId} height={46} />
            <div className="mt-1 font-mono text-xs font-bold">
              Nomor Resi: {label.waybillId}
            </div>
          </div>

          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black px-3 py-2 space-y-0.5">
              <div>
                <strong>Quantity:</strong> {label.totalQuantity} Pcs
              </div>
              <div>
                <strong>Berat:</strong> {(label.totalWeightGrams / 1000).toFixed(2)} Kg
              </div>
            </div>
            <div className="px-3 py-2 space-y-0.5">
              <div>
                <strong>Ongkir:</strong> {formatRupiah(label.shippingFee)}
              </div>
              <div>
                <strong>Asuransi:</strong> {formatRupiah(label.insuranceFee)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black px-3 py-2">
              <div className="text-[10px] font-bold uppercase mb-0.5">Penerima:</div>
              <div className="font-bold">{label.destination.recipientName}</div>
              <div>{label.destination.recipientPhone}</div>
              <div>
                {label.destination.streetAddress}
                {label.destination.district ? `, ${label.destination.district}` : ""}
                {label.destination.city ? `, ${label.destination.city}` : ""}
                {label.destination.province ? `, ${label.destination.province}` : ""}
                {label.destination.postalCode ? `, ${label.destination.postalCode}` : ""}
              </div>
            </div>
            <div className="px-3 py-2">
              <div className="text-[10px] font-bold uppercase mb-0.5">Pengirim:</div>
              <div className="font-bold">{label.origin.contactName}</div>
              <div>{label.origin.contactPhone}</div>
              <div>
                {label.origin.address}, {label.origin.postalCode}
              </div>
            </div>
          </div>

          <div className="border-b border-black px-3 py-2">
            <div className="text-[10px] font-bold uppercase mb-1">Reference Number</div>
            <BarcodePreview value={label.referenceId} height={32} />
            <div className="mt-1 font-mono text-[10px]">{label.referenceId}</div>
          </div>

          <div className="border-b border-black px-3 py-2 space-y-0.5">
            <div className="text-[10px] font-bold uppercase">Jenis Barang:</div>
            {label.items.map((it, idx) => (
              <div key={idx}>
                {it.quantity}x {it.title}
                {it.sku ? <span className="font-mono font-semibold"> - {it.sku}</span> : ""}
              </div>
            ))}
          </div>

          <div className="px-3 py-2">
            <strong>Catatan:</strong> {label.note}
          </div>
        </div>
      )}
    </AdminModal>
  )
}
