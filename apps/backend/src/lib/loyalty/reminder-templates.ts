import { storefrontAssetUrl } from "../cms/media-assets"
import type { ComposedEmailMessage } from "../notifications/email-types"
import { formatRupiahId } from "../notifications/templates"
import type { ComposedWhatsAppMessage } from "../notifications/types"

const DEFAULT_STOREFRONT_URL = "https://interdispo.id"

export interface PointsExpiringContext {
  customerName: string | null
  points: number
  pointValueRupiah: number
  /** Expiry moment (ISO); shown as a date in Asia/Jakarta. */
  expiresAt: string
  programLabel?: string
  storefrontPublicUrl?: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function formatExpiryDateId(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  })
}

function resolveParts(ctx: PointsExpiringContext) {
  const baseUrl = (ctx.storefrontPublicUrl || process.env.STOREFRONT_PUBLIC_URL || DEFAULT_STOREFRONT_URL).replace(/\/+$/, "")
  return {
    name: ctx.customerName?.trim() || "Pelanggan",
    label: ctx.programLabel?.trim() || "Poin Dispo",
    pointsText: Math.max(0, Math.round(ctx.points)).toLocaleString("id-ID"),
    valueText: formatRupiahId(ctx.points * ctx.pointValueRupiah),
    dateText: formatExpiryDateId(ctx.expiresAt),
    accountUrl: `${baseUrl}/akun?tab=poin`,
    catalogUrl: `${baseUrl}/katalog`,
  }
}

/** Email: points expiring soon (one per expiry batch). */
export function buildPointsExpiringEmail(ctx: PointsExpiringContext): ComposedEmailMessage {
  const p = resolveParts(ctx)
  const subject = `[Interdispo] ${p.pointsText} ${p.label} Anda hangus pada ${p.dateText}`
  const html = `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#f4f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Pakai sebelum ${escapeHtml(p.dateText)} agar tidak hangus.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7f9;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
        <tr><td style="padding:20px 28px;border-bottom:1px solid #e2e8f0;">
          <img src="${escapeHtml(storefrontAssetUrl("logo-interdispo.png"))}" alt="Interdispo" height="36" style="display:block;height:36px;width:auto;border:0;" />
        </td></tr>
        <tr><td style="padding:28px;">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background-color:#fef3c7;color:#92400e;">Segera Hangus</span>
          <h1 style="margin:14px 0 10px;font-size:20px;line-height:1.35;color:#0f172a;">Halo ${escapeHtml(p.name)}, poin Anda segera hangus</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
            Sebanyak <strong>${escapeHtml(p.pointsText)} ${escapeHtml(p.label)}</strong> (senilai ${escapeHtml(p.valueText)})
            akan hangus pada <strong>${escapeHtml(p.dateText)}</strong>. Gunakan sebagai potongan harga saat checkout sebelum tanggal tersebut.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;"><tr>
            <td style="border-radius:8px;background-color:#0f766e;">
              <a href="${escapeHtml(p.catalogUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Belanja Sekarang</a>
            </td>
          </tr></table>
          <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
            Lihat saldo dan riwayat poin di <a href="${escapeHtml(p.accountUrl)}" style="color:#0f766e;text-decoration:underline;">${escapeHtml(p.accountUrl)}</a>.
          </p>
        </td></tr>
        <tr><td style="background-color:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
          Email ini dikirim otomatis oleh sistem Interdispo. Mohon tidak membalas email ini.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
  const text = [
    `Halo ${p.name},`,
    "",
    `Sebanyak ${p.pointsText} ${p.label} (senilai ${p.valueText}) akan hangus pada ${p.dateText}.`,
    "Gunakan sebagai potongan harga saat checkout sebelum tanggal tersebut.",
    "",
    `Belanja: ${p.catalogUrl}`,
    `Saldo poin: ${p.accountUrl}`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")
  return { subject, html, text, magicLinkUrl: p.accountUrl, manualTrackingUrl: p.accountUrl, attachments: [] }
}

/** WhatsApp text (WAHA/mock): points expiring soon. */
export function buildPointsExpiringWhatsApp(ctx: PointsExpiringContext): ComposedWhatsAppMessage {
  const p = resolveParts(ctx)
  const textBody = [
    `Halo ${p.name},`,
    "",
    `*${p.pointsText} ${p.label}* Anda (senilai ${p.valueText}) akan hangus pada *${p.dateText}*.`,
    "Pakai sebagai potongan harga saat checkout sebelum tanggal tersebut.",
    "",
    `Lihat saldo poin: ${p.accountUrl}`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")
  return {
    textBody,
    templateParams: {
      buyerName: p.name,
      displayId: "POIN-DISPO",
      itemSummary: `${p.pointsText} ${p.label}`,
      grossAmountFormatted: p.valueText,
      paymentStatusLabel: `Hangus ${p.dateText}`,
      magicLinkUrl: p.accountUrl,
      manualTrackingUrl: p.accountUrl,
    },
  }
}
