import { formatRupiah } from "../../lib/format"
import { renderCode128SvgString } from "./code128-svg"
import type { ShippingLabelData } from "./shipping-label-modal"

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function renderSingleLabelHtml(
  label: ShippingLabelData,
  paperSize: "thermal" | "a4"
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

  const itemsHtml = label.items
    .map(
      (it) =>
        `<div>${it.quantity}x ${escapeHtml(it.title)}${
          it.sku ? ` - ${escapeHtml(it.sku)}` : ""
        }</div>`
    )
    .join("")

  return `<div class="label-page">
  <div class="label">
    <div class="row header">
      <div class="courier-left">
        <div class="courier-name">${escapeHtml(label.courierName)}</div>
        <div class="courier-svc">${escapeHtml(label.serviceName)}</div>
      </div>
      <div class="brand-center">
        <div class="brand">INTERDISPO</div>
        <div class="sub">interdispo.id</div>
      </div>
      <div class="header-right"></div>
    </div>

    <div class="row center">
      ${waybillSvg}
      <div class="waybill-text">Nomor Resi - ${escapeHtml(label.waybillId)}</div>
    </div>

    <div class="row center">
      <div>Ongkos Kirim: ${formatRupiah(label.shippingFee)}</div>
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
        <div><strong>Asuransi:</strong> ${formatRupiah(label.insuranceFee)}</div>
      </div>
    </div>

    <div class="grid2 addr-row">
      <div class="col">
        <div>Alamat Penerima:</div>
        <div>${escapeHtml(label.destination.recipientName)}</div>
        <div>${escapeHtml(label.destination.recipientPhone)}</div>
        <div>${escapeHtml(label.destination.streetAddress)}${destArea ? `, ${escapeHtml(destArea)}` : ""}</div>
      </div>
      <div class="col">
        <div>Alamat Pengirim:</div>
        <div>${escapeHtml(label.origin.contactName)}</div>
        <div>${escapeHtml(label.origin.contactPhone)}</div>
        <div>${escapeHtml(label.origin.address)}, ${escapeHtml(label.origin.postalCode)}</div>
      </div>
    </div>

    <div class="row items-row">
      <div class="items-grid">
        <div class="items-label">Jenis Barang :</div>
        <div class="items-list">${itemsHtml}</div>
      </div>
    </div>

    <div class="row items-grid">
      <div class="items-label">Catatan :</div>
      <div>${escapeHtml(label.note)}</div>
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
  paperSize: "thermal" | "a4"
): boolean {
  if (labels.length === 0) return false
  const win = window.open("", "_blank", "width=820,height=920")
  if (!win) return false

  const isThermal = paperSize === "thermal"
  const pageCss = isThermal
    ? "@page { size: 100mm 150mm; margin: 3mm; } html, body { width: 94mm; margin: 0 auto; padding: 0; }"
    : "@page { size: A4; margin: 10mm; } html, body { width: 150mm; margin: 8mm auto; padding: 0; }"

  const pagesHtml = labels.map((l) => renderSingleLabelHtml(l, paperSize)).join("\n")

  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Cetak ${labels.length} Resi Pengiriman - Interdispo</title>
<style>
  ${pageCss}
  * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #000; }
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
  .header { display: flex; align-items: center; justify-content: space-between; }
  .courier-left { width: 28%; }
  .courier-name { font-size: ${isThermal ? "12px" : "14px"}; font-weight: 900; text-transform: uppercase; color: #b91c1c; }
  .courier-svc { font-size: ${isThermal ? "8.5px" : "10px"}; font-weight: 700; text-transform: uppercase; }
  .brand-center { text-align: center; flex: 1; }
  .brand { font-size: ${isThermal ? "18px" : "22px"}; font-weight: 900; letter-spacing: 0.5px; color: #01244D; }
  .header-right { width: 28%; }
  .sub { font-size: ${isThermal ? "8.5px" : "10px"}; font-weight: 700; }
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
