import { formatRupiah } from "../../lib/format"
import { renderCode128SvgString } from "./code128-svg"
import {
  DEFAULT_SHIPPING_LABEL_SETTINGS,
  formatLabelInsuranceValue,
  formatLabelItemLine,
  maskRecipientNameValue,
  maskRecipientPhoneValue,
  type ShippingLabelPaperSize,
  type ShippingLabelSettings,
} from "./shipping-label-format"
import type { ShippingLabelData } from "./shipping-label-modal"

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function resolvePrintableImageUrl(url: string | null | undefined): string | null {
  const trimmed = (url ?? "").trim()
  if (!trimmed) return null
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed
  }
  if (typeof window !== "undefined" && trimmed.startsWith("/")) {
    return `${window.location.origin}${trimmed}`
  }
  return trimmed
}

function renderSingleLabelHtml(
  label: ShippingLabelData,
  paperSize: ShippingLabelPaperSize,
  settings: ShippingLabelSettings = DEFAULT_SHIPPING_LABEL_SETTINGS
): string {
  const isThermal = paperSize === "thermal"
  const waybillSvg = renderCode128SvgString(label.waybillId, isThermal ? 42 : 48)
  const refSvg = renderCode128SvgString(label.referenceId, isThermal ? 30 : 34)
  const weightKg = (label.totalWeightGrams / 1000).toFixed(2)
  const destArea = [
    label.destination.district,
    label.destination.city,
    label.destination.province,
    label.destination.postalCode,
  ]
    .filter(Boolean)
    .join(", ")

  const recipientName = settings.maskRecipientName
    ? maskRecipientNameValue(label.destination.recipientName)
    : label.destination.recipientName
  const recipientPhone = settings.maskRecipientPhone
    ? maskRecipientPhoneValue(label.destination.recipientPhone)
    : label.destination.recipientPhone

  const senderAddress = [label.origin.address, label.origin.postalCode]
    .filter(Boolean)
    .join(", ")

  const shippingFeeHtml = settings.showShippingFee
    ? `<div>Ongkos Kirim: ${escapeHtml(formatRupiah(label.shippingFee))}</div>`
    : ""

  const insuranceHtml = settings.showInsurance
    ? `<div><strong>Asuransi:</strong> ${escapeHtml(
        formatLabelInsuranceValue(label.insuranceFee, settings.showInsuranceNominal)
      )}</div>`
    : ""

  const senderPhoneHtml = settings.showSenderPhone
    ? `<div>${escapeHtml(label.origin.contactPhone)}</div>`
    : ""

  const senderAddressHtml =
    settings.showSenderAddress && senderAddress
      ? `<div>${escapeHtml(senderAddress)}</div>`
      : ""

  const itemsHtml = label.items
    .map((it) => `<div>${escapeHtml(formatLabelItemLine(it, settings))}</div>`)
    .join("")

  const itemsRowHtml = settings.showItemList
    ? `<div class="row items-row">
      <div class="items-grid">
        <div class="items-label">Jenis Barang :</div>
        <div class="items-list">${itemsHtml}</div>
      </div>
    </div>`
    : ""

  const courierLogoSrc = resolvePrintableImageUrl(label.courierLogoUrl)
  const brandLogoSrc = resolvePrintableImageUrl(label.brandLogoUrl)

  const courierHeaderHtml = courierLogoSrc
    ? `<img class="courier-logo" src="${escapeHtml(courierLogoSrc)}" alt="${escapeHtml(label.courierName)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-block';" /><span class="courier-fallback" style="display:none">${escapeHtml(label.courierName)}</span>`
    : `<span class="courier-fallback">${escapeHtml(label.courierName)}</span>`

  const brandHeaderHtml = brandLogoSrc
    ? `<img class="brand-logo" src="${escapeHtml(brandLogoSrc)}" alt="Interdispo" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-block';" /><span class="brand-fallback" style="display:none">INTERDISPO</span>`
    : `<span class="brand-fallback">INTERDISPO</span>`

  return `<div class="label-page">
  <div class="label">
    <div class="row header">
      <div class="header-courier">${courierHeaderHtml}</div>
      <div class="header-brand">${brandHeaderHtml}</div>
    </div>

    <div class="row center">
      ${waybillSvg}
      <div class="waybill-text">Nomor Resi - ${escapeHtml(label.waybillId)}</div>
    </div>

    <div class="row center">
      ${shippingFeeHtml}
      <div>Jenis Layanan - ${escapeHtml(label.serviceName)}${
        label.routingCode ? `. Kode Rute - ${escapeHtml(label.routingCode)}` : ""
      }</div>
    </div>

    <div class="grid2">
      <div class="col">
        <div class="field-title">No. Referensi</div>
        ${refSvg}
        <div class="ref-id">${escapeHtml(label.referenceId)}</div>
      </div>
      <div class="col stats-col">
        <div><strong>Jumlah:</strong> ${label.totalQuantity} Pcs</div>
        <div><strong>Berat:</strong> ${weightKg} Kg</div>
        ${insuranceHtml}
      </div>
    </div>

    <div class="grid2 addr-row">
      <div class="col">
        <div>Alamat Penerima:</div>
        <div>${escapeHtml(recipientName)}</div>
        <div>${escapeHtml(recipientPhone)}</div>
        <div>${escapeHtml(label.destination.streetAddress)}${destArea ? `, ${escapeHtml(destArea)}` : ""}</div>
      </div>
      <div class="col">
        <div>Alamat Pengirim:</div>
        <div>${escapeHtml(label.origin.contactName)}</div>
        ${senderPhoneHtml}
        ${senderAddressHtml}
      </div>
    </div>

    ${itemsRowHtml}

    <div class="row items-grid">
      <div class="items-label">Catatan :</div>
      <div>${escapeHtml(label.note || "-")}</div>
    </div>

    <div class="row center footer-row">
      <div>Pengiriman resmi melalui Interdispo Store</div>
      <div>interdispo.id</div>
    </div>
  </div>
</div>`
}

/**
 * Opens a multi-page print window matching the full-height structured label format,
 * automatically scaling down only when an order has many items so nothing ever clips.
 */
export function openBatchPrintWindow(
  labels: ShippingLabelData[],
  paperSize: ShippingLabelPaperSize,
  settings: ShippingLabelSettings = DEFAULT_SHIPPING_LABEL_SETTINGS
): boolean {
  if (labels.length === 0) return false
  const win = window.open("", "_blank", "width=820,height=920")
  if (!win) return false

  const isThermal = paperSize === "thermal"
  const pageCss = isThermal
    ? "@page { size: 100mm 150mm; margin: 3mm; } html, body { width: 94mm; margin: 0 auto; padding: 0; }"
    : "@page { size: A4; margin: 10mm; } html, body { width: 150mm; margin: 8mm auto; padding: 0; }"

  const pagesHtml = labels
    .map((l) => renderSingleLabelHtml(l, paperSize, settings))
    .join("\n")

  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Cetak ${labels.length} Resi Pengiriman - Interdispo</title>
<style>
  ${pageCss}
  * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .label-page { page-break-after: always; break-after: page; overflow: hidden; }
  .label-page:last-child { page-break-after: auto; break-after: auto; }
  .label {
    border: 1.5px solid #000;
    font-size: ${isThermal ? "9.5px" : "11px"};
    line-height: 1.3;
    background: #fff;
    display: flex;
    flex-direction: column;
    ${isThermal ? "min-height: 142mm;" : "min-height: 185mm;"}
  }
  .row { border-bottom: 1.5px solid #000; padding: ${isThermal ? "5px 7px" : "7px 10px"}; }
  .row:last-child { border-bottom: none; }
  .header { display: flex; align-items: center; justify-content: space-between; gap: ${isThermal ? "8px" : "12px"}; min-height: ${isThermal ? "46px" : "58px"}; }
  .header-courier { display: flex; align-items: center; justify-content: flex-start; max-width: 52%; }
  .header-brand { display: flex; align-items: center; justify-content: flex-end; max-width: 46%; }
  .courier-logo { display: block; max-height: ${isThermal ? "36px" : "46px"}; max-width: ${isThermal ? "125px" : "170px"}; width: auto; height: auto; object-fit: contain; object-position: left center; }
  .brand-logo { display: block; max-height: ${isThermal ? "26px" : "34px"}; max-width: ${isThermal ? "115px" : "155px"}; width: auto; height: auto; object-fit: contain; object-position: right center; }
  .courier-fallback { display: inline-block; border: 1.5px solid #000; padding: ${isThermal ? "2px 6px" : "3px 8px"}; font-size: ${isThermal ? "12px" : "15px"}; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px; }
  .brand-fallback { display: inline-block; font-size: ${isThermal ? "16px" : "20px"}; font-weight: 900; letter-spacing: 0.5px; color: #01244D; }
  .center { text-align: center; }
  .waybill-text { margin-top: 4px; font-size: ${isThermal ? "11px" : "13px"}; font-weight: 600; }
  .grid2 { display: flex; border-bottom: 1.5px solid #000; }
  .col { width: 50%; padding: ${isThermal ? "5px 7px" : "7px 10px"}; }
  .col:first-child { border-right: 1.5px solid #000; }
  .field-title { font-size: ${isThermal ? "9.5px" : "11px"}; margin-bottom: 3px; }
  .ref-id { font-family: monospace; font-size: ${isThermal ? "8.5px" : "10px"}; margin-top: 2px; }
  .stats-col { display: flex; flex-direction: column; justify-content: space-between; }
  .addr-row { flex: 1; }
  .items-row { flex: 1; }
  .items-grid { display: flex; gap: 8px; }
  .items-label { white-space: nowrap; min-width: ${isThermal ? "62px" : "76px"}; }
  .items-list { flex: 1; }
  .footer-row { font-size: ${isThermal ? "8.5px" : "10px"}; }
  @media print {
    .label-page { margin: 0; }
  }
</style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      var pages = document.querySelectorAll(".label-page");
      var maxPx = ${isThermal ? "536" : "980"};
      pages.forEach(function(page) {
        var lbl = page.querySelector(".label");
        if (!lbl) return;
        var h = lbl.scrollHeight;
        if (h > maxPx) {
          var ratio = maxPx / h;
          lbl.style.zoom = ratio.toFixed(3);
        }
      });
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`)
  win.document.close()
  return true
}
