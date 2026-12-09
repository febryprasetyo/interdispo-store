import { useEffect, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { encodeCode128B } from "./code128-svg"
import {
  formatLabelInsuranceValue,
  formatLabelItemLine,
  maskRecipientNameValue,
  maskRecipientPhoneValue,
  type ShippingLabelPaperSize,
  type ShippingLabelSettings,
} from "./shipping-label-format"
import type { ShippingLabelData } from "./shipping-label-modal"

export interface ShippingLabelPreviewCardProps {
  label: ShippingLabelData
  settings: ShippingLabelSettings
  paperSize?: ShippingLabelPaperSize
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
 * Shared presentational shipping label card used by both ShippingLabelModal
 * and the Live Preview on /app/settings/shipping-label so preview and print match 1:1.
 */
export function ShippingLabelPreviewCard({
  label,
  settings,
  paperSize = "thermal",
}: ShippingLabelPreviewCardProps) {
  const [courierLogoFailed, setCourierLogoFailed] = useState(false)
  const [brandLogoFailed, setBrandLogoFailed] = useState(false)

  useEffect(() => {
    setCourierLogoFailed(false)
    setBrandLogoFailed(false)
  }, [label.orderId, label.courierLogoUrl, label.brandLogoUrl])

  const isThermal = paperSize === "thermal"
  const weightKg = (label.totalWeightGrams / 1000).toFixed(2)
  const recipientName = settings.maskRecipientName
    ? maskRecipientNameValue(label.destination.recipientName)
    : label.destination.recipientName
  const recipientPhone = settings.maskRecipientPhone
    ? maskRecipientPhoneValue(label.destination.recipientPhone)
    : label.destination.recipientPhone

  const destArea = [
    label.destination.district,
    label.destination.city,
    label.destination.province,
    label.destination.postalCode,
  ]
    .filter(Boolean)
    .join(", ")

  const senderAddress = [label.origin.address, label.origin.postalCode]
    .filter(Boolean)
    .join(", ")

  const insuranceValue = formatLabelInsuranceValue(
    label.insuranceFee,
    settings.showInsuranceNominal
  )

  return (
    <div
      className={`mx-auto w-full border-2 border-black bg-white text-black leading-snug shadow-sm ${
        isThermal ? "max-w-[420px] text-[11px]" : "max-w-[540px] text-xs"
      }`}
    >
      {/* Header: Courier Logo (left) + Interdispo Brand Logo (right) */}
      <div
        className={`flex items-center justify-between gap-3 border-b-2 border-black ${
          isThermal ? "px-3 py-2 min-h-[52px]" : "px-4 py-2.5 min-h-[60px]"
        }`}
      >
        <div className="flex items-center justify-start min-w-0 max-w-[52%]">
          {label.courierLogoUrl && !courierLogoFailed ? (
            <img
              src={label.courierLogoUrl}
              alt={label.courierName}
              onError={() => setCourierLogoFailed(true)}
              className={`${
                isThermal ? "h-9 max-w-[130px]" : "h-11 max-w-[165px]"
              } w-auto object-contain object-left block`}
            />
          ) : (
            <div className="inline-block border-2 border-black px-2 py-0.5 text-sm font-black uppercase tracking-wide">
              {label.courierName}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end shrink-0 max-w-[46%]">
          {label.brandLogoUrl && !brandLogoFailed ? (
            <img
              src={label.brandLogoUrl}
              alt="Interdispo"
              onError={() => setBrandLogoFailed(true)}
              className={`${
                isThermal ? "h-7 max-w-[120px]" : "h-8 max-w-[150px]"
              } w-auto object-contain object-right block`}
            />
          ) : (
            <div className="text-right">
              <div
                className={`${
                  isThermal ? "text-base" : "text-lg"
                } font-black tracking-wide`}
                style={{ color: "#01244D" }}
              >
                INTERDISPO
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Waybill Barcode */}
      <div className="border-b-2 border-black px-3 py-2 text-center">
        <BarcodePreview value={label.waybillId} height={isThermal ? 42 : 48} />
        <div className="mt-1 font-mono text-xs font-bold">
          Nomor Resi - {label.waybillId}
        </div>
      </div>

      {/* Shipping Fee (conditional) + Service / Routing */}
      <div className="border-b-2 border-black px-3 py-1.5 text-center space-y-0.5">
        {settings.showShippingFee && (
          <div>
            <strong>Ongkos Kirim:</strong> {formatRupiah(label.shippingFee)}
          </div>
        )}
        <div>
          Jenis Layanan - {label.serviceName}
          {label.routingCode ? `. Kode Rute - ${label.routingCode}` : ""}
        </div>
      </div>

      {/* Reference Number + Stats */}
      <div className="grid grid-cols-2 border-b-2 border-black">
        <div className="border-r-2 border-black px-3 py-2">
          <div className="text-[10px] font-bold uppercase mb-1">No. Referensi</div>
          <BarcodePreview value={label.referenceId} height={isThermal ? 30 : 34} />
          <div className="mt-1 font-mono text-[10px] break-all">{label.referenceId}</div>
        </div>
        <div className="px-3 py-2 flex flex-col justify-between space-y-1">
          <div>
            <strong>Jumlah:</strong> {label.totalQuantity} Pcs
          </div>
          <div>
            <strong>Berat:</strong> {weightKg} Kg
          </div>
          {settings.showInsurance && (
            <div>
              <strong>Asuransi:</strong> {insuranceValue}
            </div>
          )}
        </div>
      </div>

      {/* Recipient & Sender */}
      <div className="grid grid-cols-2 border-b-2 border-black">
        <div className="border-r-2 border-black px-3 py-2 space-y-0.5">
          <div className="text-[10px] font-bold uppercase mb-0.5">Alamat Penerima:</div>
          <div className="font-bold">{recipientName}</div>
          <div>{recipientPhone}</div>
          <div>
            {label.destination.streetAddress}
            {destArea ? `, ${destArea}` : ""}
          </div>
        </div>
        <div className="px-3 py-2 space-y-0.5">
          <div className="text-[10px] font-bold uppercase mb-0.5">Alamat Pengirim:</div>
          <div className="font-bold">{label.origin.contactName}</div>
          {settings.showSenderPhone && <div>{label.origin.contactPhone}</div>}
          {settings.showSenderAddress && senderAddress && <div>{senderAddress}</div>}
        </div>
      </div>

      {/* Item List (conditional) */}
      {settings.showItemList && (
        <div className="border-b-2 border-black px-3 py-2">
          <div className="flex gap-2">
            <div className="font-bold whitespace-nowrap min-w-[78px]">Jenis Barang :</div>
            <div className="flex-1 space-y-0.5">
              {label.items.map((it, idx) => (
                <div key={idx}>{formatLabelItemLine(it, settings)}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Note */}
      <div className="border-b-2 border-black px-3 py-2 flex gap-2">
        <div className="font-bold whitespace-nowrap min-w-[78px]">Catatan :</div>
        <div className="flex-1">{label.note || "-"}</div>
      </div>

      {/* Footer */}
      <div className="px-3 py-1.5 text-center text-[10px] leading-tight">
        <div>Pengiriman resmi melalui Interdispo Store</div>
        <div className="font-semibold">interdispo.id</div>
      </div>
    </div>
  )
}
