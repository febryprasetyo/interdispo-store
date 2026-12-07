import fs from "fs"
import path from "path"
import type {
  ComposedEmailMessage,
  EmailAttachment,
  PaymentPaidEmailContext,
  ShipmentDispatchedEmailContext,
} from "./email-types"
import { formatOrderItemSummary, formatRupiahId } from "./templates"
import { storefrontAssetUrl } from "../cms/media-assets"

const DEFAULT_TRACKING_BASE_URL = "https://interdispo.co.id"
const LOGO_CONTENT_ID = "interdispo-logo"

let cachedLogoBase64: string | null | undefined

function loadInlineLogoAttachment(): EmailAttachment | null {
  if (cachedLogoBase64 === undefined) {
    const candidates = [
      path.resolve(process.cwd(), "src/lib/notifications/assets/logo-interdispo.png"),
      path.resolve(process.cwd(), "apps/backend/src/lib/notifications/assets/logo-interdispo.png"),
    ]
    cachedLogoBase64 = null
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        cachedLogoBase64 = fs.readFileSync(candidate).toString("base64")
        break
      }
    }
  }

  if (!cachedLogoBase64) return null
  return {
    filename: "logo-interdispo.png",
    content: cachedLogoBase64,
    contentId: LOGO_CONTENT_ID,
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function buildTrackingUrls(
  displayId: string,
  trackingToken: string,
  storefrontPublicUrl?: string
): {
  magicLinkUrl: string
  manualTrackingUrl: string
  logoUrl: string
  attachments: EmailAttachment[]
} {
  const baseUrl = (
    storefrontPublicUrl ||
    process.env.EMAIL_TRACKING_BASE_URL ||
    DEFAULT_TRACKING_BASE_URL
  ).replace(/\/+$/, "")

  const manualTrackingUrl = `${baseUrl}/lacak-pesanan`
  const magicLinkUrl = `${manualTrackingUrl}?order=${encodeURIComponent(displayId)}&token=${encodeURIComponent(trackingToken)}`
  const inlineLogo = loadInlineLogoAttachment()
  const logoUrl = inlineLogo ? `cid:${LOGO_CONTENT_ID}` : storefrontAssetUrl("logo-interdispo.png")
  const attachments = inlineLogo ? [inlineLogo] : []
  return { magicLinkUrl, manualTrackingUrl, logoUrl, attachments }
}

function renderEmailShell(params: {
  preheader: string
  logoUrl: string
  badgeLabel: string
  badgeBg: string
  badgeColor: string
  heading: string
  introHtml: string
  summaryRowsHtml: string
  itemsHtml: string
  ctaLabel: string
  magicLinkUrl: string
  manualTrackingUrl: string
  displayId: string
}): string {
  const safeMagicLink = escapeHtml(params.magicLinkUrl)
  const safeManualUrl = escapeHtml(params.manualTrackingUrl)
  const safeLogoUrl = escapeHtml(params.logoUrl)

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background-color:#ffffff;padding:20px 28px;border-bottom:1px solid #e2e8f0;">
              <img src="${safeLogoUrl}" alt="Interdispo" height="36" style="display:block;height:36px;width:auto;border:0;outline:none;text-decoration:none;" />
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background-color:${params.badgeBg};color:${params.badgeColor};">
                ${escapeHtml(params.badgeLabel)}
              </span>
              <h1 style="margin:14px 0 10px;font-size:20px;line-height:1.35;color:#0f172a;">
                ${escapeHtml(params.heading)}
              </h1>
              <div style="font-size:14px;line-height:1.6;color:#334155;">
                ${params.introHtml}
              </div>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
                <tr>
                  <td style="padding:16px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.6;">
                      ${params.summaryRowsHtml}
                    </table>
                  </td>
                </tr>
              </table>

              <div style="margin:18px 0 8px;font-size:13px;font-weight:600;color:#0f172a;">Ringkasan Produk Medis:</div>
              <ul style="margin:0 0 22px;padding-left:18px;font-size:13px;line-height:1.7;color:#334155;">
                ${params.itemsHtml}
              </ul>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td align="center" style="border-radius:8px;background-color:#0f766e;">
                    <a href="${safeMagicLink}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                      ${escapeHtml(params.ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                Jika tombol di atas tidak berfungsi, salin tautan berikut atau lacak secara manual di
                <a href="${safeManualUrl}" style="color:#0f766e;text-decoration:underline;">${safeManualUrl}</a>
                menggunakan No. Pesanan <strong>${escapeHtml(params.displayId)}</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
              Email ini dikirim otomatis oleh sistem Interdispo. Mohon tidak membalas email ini.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/** Membentuk email konfirmasi pembayaran lunas (HTML responsif + plain text). */
export function buildPaymentPaidEmail(ctx: PaymentPaidEmailContext): ComposedEmailMessage {
  const buyerName = ctx.buyerName?.trim() || "Pelanggan"
  const displayId = ctx.displayId.trim()
  const grossFormatted = formatRupiahId(ctx.grossAmount)
  const { bulletLines } = formatOrderItemSummary(ctx.items, 10)
  const { magicLinkUrl, manualTrackingUrl, logoUrl, attachments } = buildTrackingUrls(
    displayId,
    ctx.trackingToken,
    ctx.storefrontPublicUrl
  )

  const subject = `[Interdispo] Pembayaran Diterima — Pesanan #${displayId}`
  const itemsHtml = bulletLines
    .map((line) => `<li>${escapeHtml(line.replace(/^- /, ""))}</li>`)
    .join("")

  const summaryRowsHtml = `
    <tr>
      <td style="color:#64748b;padding:3px 0;width:150px;">No. Pesanan</td>
      <td style="font-weight:600;color:#0f172a;padding:3px 0;">${escapeHtml(displayId)}</td>
    </tr>
    <tr>
      <td style="color:#64748b;padding:3px 0;">Status Pembayaran</td>
      <td style="font-weight:600;color:#0f766e;padding:3px 0;">LUNAS (Pembayaran Diterima)</td>
    </tr>
    <tr>
      <td style="color:#64748b;padding:3px 0;">Total Pembayaran</td>
      <td style="font-weight:700;color:#0f172a;padding:3px 0;">${escapeHtml(grossFormatted)}</td>
    </tr>
  `

  const html = renderEmailShell({
    preheader: `Pembayaran pesanan ${displayId} sebesar ${grossFormatted} telah diterima.`,
    logoUrl,
    badgeLabel: "Pembayaran Lunas",
    badgeBg: "#ccfbf1",
    badgeColor: "#0f766e",
    heading: `Terima kasih, ${buyerName}!`,
    introHtml:
      "Pembayaran Anda telah kami terima dan pesanan Anda sedang kami siapkan untuk proses pengemasan dan pengiriman.",
    summaryRowsHtml,
    itemsHtml,
    ctaLabel: "Lacak Pesanan",
    magicLinkUrl,
    manualTrackingUrl,
    displayId,
  })

  const text = [
    `Halo ${buyerName},`,
    "",
    "Pembayaran Anda telah kami terima dan pesanan Anda sedang kami siapkan.",
    "",
    `No. Pesanan: ${displayId}`,
    "Status Pembayaran: LUNAS (Pembayaran Diterima)",
    `Total Pembayaran: ${grossFormatted}`,
    "",
    "Ringkasan Produk Medis:",
    ...bulletLines,
    "",
    `Lacak pesanan Anda dalam 1 klik: ${magicLinkUrl}`,
    `Atau lacak manual di ${manualTrackingUrl} dengan No. Pesanan ${displayId}.`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")

  return { subject, html, text, magicLinkUrl, manualTrackingUrl, attachments }
}

/** Membentuk email notifikasi pengiriman beserta nomor resi dan magic link tracking. */
export function buildShipmentDispatchedEmail(
  ctx: ShipmentDispatchedEmailContext
): ComposedEmailMessage {
  const buyerName = ctx.buyerName?.trim() || "Pelanggan"
  const displayId = ctx.displayId.trim()
  const courierLabel = [ctx.courierName.trim(), ctx.courierServiceName?.trim()]
    .filter(Boolean)
    .join(" - ")
  const waybillId = ctx.waybillId.trim()
  const { bulletLines } = formatOrderItemSummary(ctx.items, 10)
  const { magicLinkUrl, manualTrackingUrl, logoUrl, attachments } = buildTrackingUrls(
    displayId,
    ctx.trackingToken,
    ctx.storefrontPublicUrl
  )

  const subject = `[Interdispo] Pesanan #${displayId} Telah Dikirim Kurir`
  const itemsHtml = bulletLines
    .map((line) => `<li>${escapeHtml(line.replace(/^- /, ""))}</li>`)
    .join("")

  const summaryRowsHtml = `
    <tr>
      <td style="color:#64748b;padding:3px 0;width:150px;">No. Pesanan</td>
      <td style="font-weight:600;color:#0f172a;padding:3px 0;">${escapeHtml(displayId)}</td>
    </tr>
    <tr>
      <td style="color:#64748b;padding:3px 0;">Kurir / Layanan</td>
      <td style="font-weight:600;color:#0f172a;padding:3px 0;">${escapeHtml(courierLabel)}</td>
    </tr>
    <tr>
      <td style="color:#64748b;padding:3px 0;">Nomor Resi</td>
      <td style="font-weight:700;color:#0f3d5e;font-family:monospace;font-size:14px;padding:3px 0;">${escapeHtml(waybillId)}</td>
    </tr>
  `

  const html = renderEmailShell({
    preheader: `Pesanan ${displayId} telah dikirim via ${courierLabel} (Resi: ${waybillId}).`,
    logoUrl,
    badgeLabel: "Dalam Pengiriman",
    badgeBg: "#dbeafe",
    badgeColor: "#1d4ed8",
    heading: `Pesanan Anda sedang dikirim, ${buyerName}!`,
    introHtml:
      "Paket perlengkapan medis Anda telah diserahkan kepada kurir. Gunakan nomor resi atau tombol pelacakan di bawah untuk memantau perjalanan paket.",
    summaryRowsHtml,
    itemsHtml,
    ctaLabel: "Lacak Pengiriman Sekarang",
    magicLinkUrl,
    manualTrackingUrl,
    displayId,
  })

  const text = [
    `Halo ${buyerName},`,
    "",
    "Paket perlengkapan medis Anda telah diserahkan kepada kurir.",
    "",
    `No. Pesanan: ${displayId}`,
    `Kurir / Layanan: ${courierLabel}`,
    `Nomor Resi: ${waybillId}`,
    "",
    "Ringkasan Produk Medis:",
    ...bulletLines,
    "",
    `Lacak pengiriman Anda dalam 1 klik: ${magicLinkUrl}`,
    `Atau lacak manual di ${manualTrackingUrl} dengan No. Pesanan ${displayId}.`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")

  return { subject, html, text, magicLinkUrl, manualTrackingUrl, attachments }
}
